import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, test, vi } from "vitest";
import { getPublicPaths } from "../../app/content/products/registry";
import { siteConfig } from "../../app/content/site";
import { getSitemapPaths } from "../../scripts/generate-static-metadata";
import { buildIndexNowSnapshot, notifyIndexNow } from "../../scripts/indexnow";

const origin = siteConfig.canonicalOrigin;
const key = "test-indexnow-key";
const keyLocation = `${origin}/${key}.txt`;

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("IndexNow snapshots", () => {
  test("uses the sitemap's public, canonical paths, including product exports", () => {
    const paths = getSitemapPaths(getPublicPaths());
    expect(paths).toContain("/");
    expect(paths).toContain("/products/ratebench/");
    expect(paths).toContain("/products/wgportal/ru/blog/amneziawg-vs-wireguard/");
    expect(paths).not.toContain("/products/wgportal/blog/amneziawg-vs-wireguard/ru/");
    expect(paths.some((path) => path.includes("fixture-product"))).toBe(false);
  });

  test("compares page content and metadata without tracking styles or bundle names", async () => {
    const root = await mkdtemp(join(tmpdir(), "keyflare-indexnow-"));
    try {
      const path = "/products/wgportal/ru";
      await mkdir(join(root, path), { recursive: true });
      async function snapshot(text: string, title: string, version: string) {
        await writeFile(
          join(root, path, "index.html"),
          `<title>${title}</title><link rel="stylesheet" href="/${version}.css">
           <link rel="modulepreload" href="/${version}.js">
           <p class="${version}">${text}</p><script>import("/${version}.js")</script>`,
        );
        return buildIndexNowSnapshot(root, [path]);
      }
      const initial = await snapshot("Текст", "WG Portal", "v1");
      expect(Object.keys(initial)).toEqual([`${origin}${path}/`]);
      expect(await snapshot("Текст", "WG Portal", "v2")).toEqual(initial);
      expect(await snapshot("Изменение", "WG Portal", "v1")).not.toEqual(initial);
      expect(await snapshot("Текст", "Новый заголовок", "v1")).not.toEqual(initial);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

describe("IndexNow notifications", () => {
  const current = {
    [`${origin}/`]: "same",
    [`${origin}/products/`]: "changed",
    [`${origin}/products/wgportal/ru/`]: "new",
  };
  const previous = {
    [`${origin}/`]: "same",
    [`${origin}/products/`]: "old",
    [`${origin}/retired/`]: "removed",
  };

  test("verifies the live key without submitting the whole site on startup or redeploy", async () => {
    const request = vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(key));
    await notifyIndexNow(key, current);
    await notifyIndexNow(key, current, current);
    expect(request.mock.calls.map(([url]) => url)).toEqual([keyLocation, keyLocation]);
  });

  test("notifies only changed, new and removed URLs after key verification", async () => {
    const request = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(key))
      .mockResolvedValueOnce(new Response(null, { status: 202 }));
    await notifyIndexNow(key, current, previous);
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[0][0]).toBe(keyLocation);
    const [endpoint, options] = request.mock.calls[1];
    expect(endpoint).toBe("https://api.indexnow.org/indexnow");
    expect(options?.method).toBe("POST");
    expect(new Headers(options?.headers).get("content-type")).toBe(
      "application/json; charset=utf-8",
    );
    expect(JSON.parse(String(options?.body))).toEqual({
      host: "www.keyflare.studio",
      key,
      keyLocation,
      urlList: [`${origin}/products/`, `${origin}/products/wgportal/ru/`, `${origin}/retired/`],
    });
  });

  test("never posts with an incorrect live key", async () => {
    vi.useFakeTimers();
    const request = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("wrong"));
    const result = expect(notifyIndexNow(key, current, previous)).rejects.toThrow("verification");
    await vi.runAllTimersAsync();
    await result;
    expect(request.mock.calls.every(([url]) => url === keyLocation)).toBe(true);
  });

  test("rejects foreign URLs from a previous snapshot", async () => {
    const request = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(key));
    await expect(notifyIndexNow(key, current, { "https://other.example/": "old" })).rejects.toThrow(
      "URL",
    );
    expect(request.mock.calls.every(([url]) => url === keyLocation)).toBe(true);
  });

  test("surfaces rate limits so the last successful snapshot is retained", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(key))
      .mockResolvedValueOnce(new Response(null, { status: 429 }));
    await expect(notifyIndexNow(key, current, previous)).rejects.toThrow("429");
  });

  test("splits large changes at the protocol limit", async () => {
    const request = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(key))
      .mockResolvedValue(new Response(null, { status: 200 }));
    const pages = Object.fromEntries(
      Array.from({ length: 10_001 }, (_, i) => [`${origin}/page-${i}/`, "new"]),
    );
    await notifyIndexNow(key, pages, {});
    expect(
      request.mock.calls.slice(1).map(([, init]) => JSON.parse(String(init?.body)).urlList.length),
    ).toEqual([10_000, 1]);
  });
});
