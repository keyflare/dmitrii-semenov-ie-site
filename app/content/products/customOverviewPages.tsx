import type { ComponentType } from "react";
import { BaziroOverview } from "./baziro/Overview";
import { PaletteMasterOverview } from "./palette-master/Overview";
import type { Product, ProductCustomOverviewKey } from "./types";

export type CustomProductOverviewProps = {
  product: Product;
};

export const customProductOverviewPages: Record<
  ProductCustomOverviewKey,
  ComponentType<CustomProductOverviewProps>
> = {
  "palette-master": PaletteMasterOverview,
  baziro: BaziroOverview,
};

export function getCustomProductOverview(key: ProductCustomOverviewKey) {
  return customProductOverviewPages[key];
}
