import { JSDOM } from "jsdom";
import { renderToStaticMarkup } from "react-dom/server";
import { createRoutesStub, MemoryRouter } from "react-router";
import { describe, expect, test } from "vitest";
import { getPrerenderPaths } from "../../app/content/products/registry";
import HomeRoute from "../../app/routes/home";
import ProductsIndexRoute from "../../app/routes/products-index";
import {
  getProductOverviewProduct,
  ProductOverviewContent,
} from "../../app/routes/product-overview";
import { getProductPrivacyProduct, ProductPrivacyContent } from "../../app/routes/product-privacy";
import { getProductSupportProduct } from "../../app/routes/product-support";

describe("Baziro", () => {
  test.each([
    ["/", HomeRoute],
    ["/products/", ProductsIndexRoute],
  ] as const)("%s links the card to Baziro independently of the two buttons", (path, Component) => {
    const Stub = createRoutesStub([{ path, Component }]);
    const page = JSDOM.fragment(renderToStaticMarkup(<Stub initialEntries={[path]} />));
    const cards = page.querySelectorAll('[data-product-card="baziro"]');
    expect(cards).toHaveLength(1);
    const card = cards[0];
    expect(card.textContent).toContain("DESKTOP APP");
    expect(card.textContent).toContain("Git client for macOS");
    expect(card.textContent).not.toContain("Coming Soon");
    const icon = card.querySelector<HTMLImageElement>(":is(h2, h3) img")!;
    // Solar Ember has 25px of transparent padding on each edge of its 256px canvas.
    expect((icon.width - 50) * Number(icon.style.scale || 1)).toBeCloseTo(icon.width);
    const body = card.querySelector<HTMLAnchorElement>(":scope > a");
    expect(body?.getAttribute("href")).toBe("https://baziro.dev/");
    expect(body?.target).toBe("_blank");
    expect(body?.rel).toContain("noreferrer");
    expect(body?.tabIndex).toBe(-1);
    const links = card.querySelectorAll<HTMLAnchorElement>("nav a");
    expect(links).toHaveLength(2);
    expect(links[0].textContent).toContain("Learn more");
    expect(links[0].getAttribute("href")).toBe("/products/baziro/");
    expect(links[0].target).toBe("");
    expect(links[1].textContent).toContain("Website");
    expect(links[1].getAttribute("href")).toBe("https://baziro.dev/");
    expect(links[1].target).toBe("_blank");
    expect(links[1].rel).toContain("noreferrer");
  });

  test("prerenders the studio overview with features, the official site and document links", () => {
    expect(getPrerenderPaths()).toEqual(
      expect.arrayContaining([
        "/products/baziro",
        "/products/baziro/privacy",
        "/products/baziro/support",
      ]),
    );
    const product = getProductOverviewProduct("baziro");
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ProductOverviewContent product={product} />
      </MemoryRouter>,
    );
    expect(html).toMatch(/commit graph/i);
    expect(html).toMatch(/worktree/i);
    expect(html).toMatch(/terminal/i);
    expect(html).toContain('href="https://baziro.dev/"');
    expect(html).toContain('href="/products/baziro/privacy/"');
    expect(html).toContain('href="/products/baziro/support/"');
    expect(getProductSupportProduct("baziro")).toBe(product);
  });

  test("distinguishes studio analytics, app telemetry and the beta website", () => {
    const product = getProductPrivacyProduct("baziro");
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ProductPrivacyContent product={product} />
      </MemoryRouter>,
    );
    expect(html).toContain("Firebase");
    expect(html).toContain("Yandex Metrica");
    expect(html).toContain('href="https://baziro.dev/privacy"');
  });
});
