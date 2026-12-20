import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import { getPublicPaths } from "../app/content/products/registry";
import { siteConfig } from "../app/content/site";
import { getSitemapPaths } from "./generate-static-metadata";
import { indexNowKeyFile } from "./indexnow-key";

type Snapshot = Record<string, string>;
const origin = siteConfig.canonicalOrigin;
const batchSize = 10_000;

function fingerprint(html: string) {
  const dom = new JSDOM(html);
  try {
    const doc = dom.window.document;
    // Ignore bundler and presentation changes, but keep metadata and structured data.
    const omit =
      'style, script:not([type="application/ld+json"]), link:not([rel="canonical"], [rel="alternate"])';
    for (const element of doc.querySelectorAll(omit)) element.remove();
    for (const element of doc.querySelectorAll("[class], [style]")) {
      element.removeAttribute("class");
      element.removeAttribute("style");
    }
    return createHash("sha256")
      .update(doc.documentElement.outerHTML.replace(/\s+/g, " "))
      .digest("hex");
  } finally {
    dom.window.close();
  }
}

export async function buildIndexNowSnapshot(buildRoot: string, paths = getPublicPaths()) {
  const snapshot: Snapshot = {};
  for (const path of getSitemapPaths(paths)) {
    const html = await readFile(join(buildRoot, path, "index.html"), "utf8");
    snapshot[origin + path] = fingerprint(html);
  }
  return snapshot;
}

async function verifyKey(keyLocation: string, key: string) {
  // A new Pages deployment can take a moment to reach the CDN.
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt) await new Promise((resolve) => setTimeout(resolve, 5000));
    const response = await fetch(keyLocation, {
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 200 && (await response.text()) === key) return;
  }
  throw new Error("IndexNow key verification failed on the live site.");
}

export async function notifyIndexNow(key: string, current: Snapshot, previous?: Snapshot) {
  const keyLocation = `${origin}/${indexNowKeyFile(key)}`;
  await verifyKey(keyLocation, key);
  if (!previous) {
    console.log("IndexNow verified. Recording the first snapshot without submitting old pages.");
    return;
  }

  const urls = new Set([...Object.keys(current), ...Object.keys(previous)]);
  const changed = [...urls].filter((url) => current[url] !== previous[url]);
  if (changed.some((url) => !url.startsWith(`${origin}/`) || new URL(url).href !== url)) {
    throw new Error("Unexpected URL in IndexNow snapshot.");
  }
  console.log(`IndexNow detected ${changed.length} changed URLs.`);
  for (let start = 0; start < changed.length; start += batchSize) {
    const urlList = changed.slice(start, start + batchSize);
    const response = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(origin).host, key, keyLocation, urlList }),
      redirect: "error",
      signal: AbortSignal.timeout(30_000),
    });
    if (response.status !== 200 && response.status !== 202) {
      throw new Error(`IndexNow submission failed (HTTP ${response.status}).`);
    }
    console.log(`IndexNow received ${urlList.length} URLs (HTTP ${response.status}).`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const key = process.env.INDEXNOW_KEY;
  if (!key) throw new Error("Missing INDEXNOW_KEY.");
  const previousFile = process.argv[2];
  const previous = previousFile ? JSON.parse(await readFile(previousFile, "utf8")) : undefined;
  const current = await buildIndexNowSnapshot("build/client");
  await notifyIndexNow(key, current, previous);
  await writeFile("build/indexnow.json", JSON.stringify(current));
}
