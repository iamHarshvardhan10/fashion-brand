import { cacheLife, cacheTag } from "next/cache";
import { categories as fallbackCategories } from "@/lib/home-data";

// Server-side only: talks to Express directly rather than through the /api rewrite.
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:9000";

// Expired by the dashboard whenever categories or sub-categories change (see lib/actions/navigation.ts)
export const CATALOG_TAG = "catalog";

// URL helpers live in a client-safe module; re-exported so server code can keep importing them from here
export { categoryHref, parseProductId, productHref, SHOP_PATH } from "@/lib/shop-links";

export type ShopSubCategory = {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    imageUrl: string | null;
    productCount: number;
};

export type ShopCategory = {
    id: string | null; // null when served from the offline fallback
    name: string;
    slug: string;
    description: string | null;
    imageUrl: string | null;
    productCount: number;
    subCategories: ShopSubCategory[];
};

export type ShopProduct = {
    id: string;
    slug: string;
    name: string;
    price: number; // paise
    mrp: number; // paise
    tag: "NEW" | "BESTSELLER" | "FEW_LEFT" | null;
    totalStock: number;
    image: { url: string; alt: string | null } | null;
    hoverImage: { url: string; alt: string | null } | null;
    category: { id: string; name: string; slug: string };
    subCategory: { id: string; name: string; slug: string } | null;
};

type ProductUrlParts = Pick<ShopProduct, "id" | "slug" | "category" | "subCategory">;

export type ShopProductDetail = ProductUrlParts & {
    name: string;
    description: string | null;
    highlights: string[];
    price: number; // paise
    mrp: number; // paise
    tag: ShopProduct["tag"];
    totalStock: number;
    brand: string | null;
    modelInfo: string | null;
    countryOfOrigin: string;
    manufacturerDetails: string | null;
    packerDetails: string | null;
    importerDetails: string | null;
    netQuantity: string | null;
    isReturnable: boolean;
    isExchangeable: boolean;
    returnWindowDays: number;
    codAvailable: boolean;
    maxPerOrder: number | null;
    metaTitle: string | null;
    metaDescription: string | null;
    images: { id: string; url: string; alt: string | null; color: string | null }[];
    variants: { id: string; size: string; color: string | null; stock: number; price: number | null; mrp: number | null }[];
    attributes: { label: string; values: string[] }[];
};

export const SORTS = [
    { value: "newest", label: "Newest" },
    { value: "price-asc", label: "Price: low to high" },
    { value: "price-desc", label: "Price: high to low" },
] as const;
export type ShopSort = (typeof SORTS)[number]["value"];
export const isShopSort = (value: unknown): value is ShopSort => SORTS.some((s) => s.value === value);

export const PAGE_SIZE = 24;

// Local photo for a category when the dashboard hasn't uploaded one
export const fallbackImage = (slug: string) => fallbackCategories.find((c) => c.slug === slug)?.image ?? null;

const offlineCategory = (slug: string): ShopCategory | null => {
    const c = fallbackCategories.find((item) => item.slug === slug);
    return c
        ? { id: null, name: c.label, slug: c.slug, description: null, imageUrl: c.image, productCount: 0, subCategories: [] }
        : null;
};

class NotFound extends Error {}

async function get<T>(path: string): Promise<T> {
    const res = await fetch(`${BACKEND_URL}/api${path}`);
    if (res.status === 404) throw new NotFound(path);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return ((await res.json()) as { data: T }).data;
}

const describe = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Live categories for /shop. Falls back to the home page's list if the API is unreachable.
export async function getShopCategories(): Promise<ShopCategory[]> {
    "use cache";
    cacheLife("hours");
    cacheTag(CATALOG_TAG);

    try {
        const list = await get<(Omit<ShopCategory, "productCount" | "subCategories"> & {
            subCategories: Omit<ShopSubCategory, "productCount">[];
        })[]>("/categories?withSubCategories=true");
        return list.map((c) => ({
            id: c.id,
            name: c.name,
            slug: c.slug,
            description: c.description,
            imageUrl: c.imageUrl ?? fallbackImage(c.slug),
            productCount: 0,
            subCategories: c.subCategories.map((s) => ({ ...s, productCount: 0 })),
        }));
    } catch (error) {
        console.error("Could not load categories:", describe(error));
        return fallbackCategories.map((c) => offlineCategory(c.slug)!);
    }
}

// One category with its sub-categories. null = no such (live) category.
export async function getShopCategory(slug: string): Promise<ShopCategory | null> {
    "use cache";
    cacheLife("hours");
    cacheTag(CATALOG_TAG);

    try {
        const category = await get<ShopCategory>(`/categories/slug/${encodeURIComponent(slug)}`);
        return { ...category, imageUrl: category.imageUrl ?? fallbackImage(category.slug) };
    } catch (error) {
        if (error instanceof NotFound) return null;
        // An unreachable API shouldn't 404 the categories the home page links to
        console.error(`Could not load category ${slug}:`, describe(error));
        return offlineCategory(slug);
    }
}

// A live product by id (or slug). null = not found or not published.
export async function getShopProduct(ref: string): Promise<ShopProductDetail | null> {
    "use cache";
    cacheLife("minutes");
    cacheTag(CATALOG_TAG);

    try {
        return await get<ShopProductDetail>(`/products/${encodeURIComponent(ref)}`);
    } catch (error) {
        if (!(error instanceof NotFound)) console.error(`Could not load product ${ref}:`, describe(error));
        return null;
    }
}

export type ProductPage = { items: ShopProduct[]; total: number; page: number; pageSize: number };

export async function getShopProducts(params: {
    categoryId: string;
    subCategoryId?: string;
    sort: ShopSort;
    page: number;
}): Promise<ProductPage> {
    "use cache";
    cacheLife("minutes"); // product edits show up within a few minutes
    cacheTag(CATALOG_TAG);

    const query = new URLSearchParams({
        categoryId: params.categoryId,
        sort: params.sort,
        page: String(params.page),
        pageSize: String(PAGE_SIZE),
    });
    if (params.subCategoryId) query.set("subCategoryId", params.subCategoryId);

    try {
        return await get<ProductPage>(`/products?${query}`);
    } catch (error) {
        console.error("Could not load products:", describe(error));
        return { items: [], total: 0, page: params.page, pageSize: PAGE_SIZE };
    }
}
