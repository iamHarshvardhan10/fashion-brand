import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
    categoryHref,
    getShopCategories,
    getShopCategory,
    getShopProducts,
    isShopSort,
    type ProductPage,
} from "@/lib/catalog";
import CategoryHeader from "@/components/shop/CategoryHeader";
import ProductListing from "@/components/shop/ProductListing";
import { Skeleton } from "@/components/ui/skeleton";

type Params = { category: string; sub?: string };
type SearchParams = Record<string, string | string[] | undefined>;

async function resolve({ category: slug, sub: subSlug }: Params) {
    const category = await getShopCategory(slug);
    if (!category) return null;
    const sub = subSlug ? category.subCategories.find((s) => s.slug === subSlug) : undefined;
    if (subSlug && !sub) return null;
    return { category, sub };
}

export async function categoryMetadata(params: Params): Promise<Metadata> {
    const found = await resolve(params);
    if (!found) return {};
    const { category, sub } = found;
    return {
        title: sub ? `${sub.name} · ${category.name}` : category.name,
        description: sub?.description ?? category.description ?? `Shop ${category.name.toLowerCase()} online.`,
    };
}

// Shared by /shop/[category] and /shop/[category]/[sub]
export default async function CategoryView({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
    const found = await resolve(params);
    if (!found) notFound();
    const { category, sub } = found;

    const sort = isShopSort(searchParams.sort) ? searchParams.sort : "newest";
    const page = Math.max(1, Number.parseInt(String(searchParams.page ?? "1"), 10) || 1);

    const [allCategories, result]: [Awaited<ReturnType<typeof getShopCategories>>, ProductPage] = await Promise.all([
        getShopCategories(),
        // The offline fallback has no id, so there is nothing to query
        category.id
            ? getShopProducts({ categoryId: category.id, subCategoryId: sub?.id, sort, page })
            : { items: [], total: 0, page, pageSize: 1 },
    ]);

    return (
        <>
            <CategoryHeader category={category} sub={sub} allCategories={allCategories} />
            <ProductListing result={result} sort={sort} basePath={categoryHref(category.slug, sub?.slug)} />
        </>
    );
}

export function CategorySkeleton() {
    return (
        <div aria-busy aria-label="Loading">
            <div className="bg-neutral-950 px-4 pb-6 md:px-8 lg:px-12">
                <div className="flex gap-7 border-b border-cream/10 py-4">
                    {Array.from({ length: 6 }, (_, i) => (
                        <Skeleton key={i} className="h-3 w-16 rounded-none bg-cream/10" />
                    ))}
                </div>
                <div className="flex items-center justify-between gap-10 py-10">
                    <div className="flex-1">
                        <Skeleton className="h-3 w-40 rounded-none bg-cream/10" />
                        <Skeleton className="mt-14 h-3 w-24 rounded-none bg-cream/10" />
                        <Skeleton className="mt-4 h-20 w-2/3 max-w-lg rounded-none bg-cream/10 md:h-28" />
                    </div>
                    <Skeleton className="hidden size-64 rounded-full bg-cream/10 md:block lg:size-80" />
                </div>
                <div className="flex gap-2">
                    {Array.from({ length: 4 }, (_, i) => (
                        <Skeleton key={i} className="h-9 w-28 rounded-full bg-cream/10" />
                    ))}
                </div>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-10 px-4 py-10 md:grid-cols-3 md:px-8 lg:grid-cols-4 lg:gap-x-5">
                {Array.from({ length: 8 }, (_, i) => (
                    <div key={i}>
                        <Skeleton className="aspect-3/4 rounded-none" />
                        <Skeleton className="mt-3 h-3 w-3/4 rounded-none" />
                        <Skeleton className="mt-2 h-3 w-1/3 rounded-none" />
                    </div>
                ))}
            </div>
        </div>
    );
}
