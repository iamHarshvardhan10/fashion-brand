// Client-safe storefront URL helpers (lib/catalog.ts holds the cached server fetches,
// which client components must not import).

export const SHOP_PATH = "/shop";

export const categoryHref = (category: string, sub?: string) => [SHOP_PATH, category, sub].filter(Boolean).join("/");

// /shop/shirts/casual-shirts/striped-relaxed-shirt-cmwl4odue0045wsve4dsidbvy
// The trailing id is what the page looks up; category, sub-category and slug are for people and
// search engines, and the page redirects to this canonical form when any of them is out of date.
export const productHref = (p: { id: string; slug: string; category: { slug: string }; subCategory?: { slug: string } | null }) =>
    [SHOP_PATH, p.category.slug, p.subCategory?.slug, `${p.slug}-${p.id}`].filter(Boolean).join("/");

// Product ids are cuids (c + 24 chars); UUIDs are accepted too in case ids change format
const PRODUCT_ID = /-(c[a-z0-9]{24}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

// The product id at the end of a URL segment, or null if the segment isn't a product
export const parseProductId = (segment: string) => decodeURIComponent(segment).match(PRODUCT_ID)?.[1] ?? null;
