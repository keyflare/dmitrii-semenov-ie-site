import type { MDXComponents } from "mdx/types";
import type { ComponentType } from "react";
import BaziroPrivacy from "./baziro/privacy.mdx";
import PaletteMasterOverview from "./palette-master/overview.mdx";
import PaletteMasterPrivacy from "./palette-master/privacy.mdx";
import PaletteMasterSupport from "./palette-master/support.mdx";
import type { ProductMdxContentKey } from "./types";

export type ProductMdxComponent = ComponentType<{
  components?: MDXComponents;
}>;

export const productMdxContent: Record<ProductMdxContentKey, ProductMdxComponent> = {
  "baziro-privacy": BaziroPrivacy,
  "palette-master-overview": PaletteMasterOverview,
  "palette-master-support": PaletteMasterSupport,
  "palette-master-privacy": PaletteMasterPrivacy,
};

export function getProductMdxContent(key: ProductMdxContentKey) {
  return productMdxContent[key];
}
