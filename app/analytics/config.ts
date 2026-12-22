import { getProductPaths, products, studioPaths } from "../content/products/registry";
import type { Product } from "../content/products/types";
import { siteConfig } from "../content/site";
import type { AnalyticsConfig } from "./runtime";

// Website counters are separate from each product's in-app AppMetrica project.
const counters = {
  studio: 114594196,
  "palette-master": 114594650,
  ratebench: 114223600,
  wgportal: 114594894,
} as const;

export const analyticsScriptPath = "/site-analytics.js";

// Baziro's separate website lives on baziro.dev. Only its studio listing is hosted here.
const studioListings = new Set(["baziro"]);

export function buildAnalyticsConfig(registry: Product[] = products): AnalyticsConfig {
  const published = registry.filter((product) => product.status === "published");
  return {
    origin: siteConfig.canonicalOrigin,
    sites: Object.entries(counters).map(([key, counterId]) => ({
      key,
      counterId,
      paths: [
        ...(key === "studio" ? studioPaths : []),
        ...published
          .filter(({ slug }) => (studioListings.has(slug) ? "studio" : slug) === key)
          .flatMap(getProductPaths),
      ],
    })),
  };
}

export const analyticsConfig = buildAnalyticsConfig();
