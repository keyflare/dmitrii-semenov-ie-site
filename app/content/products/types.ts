export type ProductStatus = "published" | "draft" | "fixture";

export type ProductType = "mobile-app" | "mobile-game" | "desktop-app" | "tool" | "software";

export type ProductPlatform = "tvos" | "ios" | "android" | "macos" | "windows" | "linux" | "web";

export type ProductReleaseStage = "in-development";

export type PrivacyProfile = {
  usesAdMob: boolean;
  usesAnalytics: boolean;
  usesCrashReporting: boolean;
  usesSubscriptions: boolean;
  hasAccounts: boolean;
  collectsPersonalData: boolean;
  requiresDataDeletionPage: boolean;
  thirdPartyServices: string[];
};

export const productCustomOverviewKeys = ["palette-master", "baziro"] as const;

export type ProductCustomOverviewKey = (typeof productCustomOverviewKeys)[number];

export const productMdxContentKeys = [
  "palette-master-overview",
  "palette-master-support",
  "palette-master-privacy",
  "baziro-privacy",
] as const;

export type ProductMdxContentKey = (typeof productMdxContentKeys)[number];

export type ProductOverviewPresentation =
  | { mode: "standard" }
  | { mode: "standard-with-mdx"; contentKey: ProductMdxContentKey }
  | { mode: "custom"; componentKey: ProductCustomOverviewKey };

export type ProductSupportPresentation =
  { mode: "standard" } | { mode: "mdx"; contentKey: ProductMdxContentKey };

export type ProductPrivacyPresentation =
  | { mode: "generated" }
  | { mode: "generated-with-mdx"; contentKey: ProductMdxContentKey }
  | { mode: "mdx"; contentKey: ProductMdxContentKey };

export type ProductTermsPresentation = {
  mode: "mdx";
  contentKey: ProductMdxContentKey;
};

export type ProductPresentation = {
  overview: ProductOverviewPresentation;
  support: ProductSupportPresentation;
  privacy: ProductPrivacyPresentation;
  terms?: ProductTermsPresentation;
};

export type ProductVisualVolume = "calm" | "poster" | "immersive";

export const productPageSurfaces = ["ledger"] as const;

export type ProductPageSurface = (typeof productPageSurfaces)[number];

export type ProductTheme = {
  accentPrimary: string;
  accentSecondary: string;
  accentTertiary: string;
  ink: string;
  surface: string;
  gradient: string;
  visualVolume: ProductVisualVolume;
  pageSurface?: ProductPageSurface;
};

export const productCardMediaKinds = ["iphone", "illustration"] as const;

export type ProductCardImage = {
  src: string;
  width: number;
  height: number;
};

export type ProductCardMedia = ProductCardImage & {
  kind: (typeof productCardMediaKinds)[number];
  alt: string;
};

type ProductMetadata = {
  status: ProductStatus;
  slug: string;
  name: string;
  type: ProductType;
  shortDescription: string;
  platforms: ProductPlatform[];
  releaseStage?: ProductReleaseStage;
  supportEmail: string;
  lastUpdated: string;
  storeLinks: Partial<Record<ProductPlatform, string>>;
  websiteUrl?: string;
  cardIcon?: ProductCardImage;
  cardIconScale?: number;
  cardMedia?: ProductCardMedia;
  theme?: ProductTheme;
  privacyProfile: PrivacyProfile;
};

export type LocalProduct = ProductMetadata & {
  presentation: ProductPresentation;
  staticSite?: never;
};

export type StaticProduct = ProductMetadata & {
  staticSite: {
    hasTerms?: boolean;
    additionalPages?: string[];
  };
  presentation?: never;
};

export type Product = LocalProduct | StaticProduct;

export function hasProductTerms(product: Product): boolean {
  return Boolean(product.staticSite?.hasTerms || product.presentation?.terms);
}
