import { Suspense } from "react";
import { parseProductId } from "@/lib/catalog";
import ProductView, { productMetadata } from "@/components/product/ProductView";
import ProductSkeleton from "@/components/product/ProductSkeleton";
import CategoryView, { CategorySkeleton, categoryMetadata } from "@/components/shop/CategoryView";

// Either a sub-category (/shop/tshirts/oversized-tees) or a product that has no sub-category
// (/shop/tshirts/plain-tee-<id>). Product segments always end in the product id.
export async function generateMetadata({ params }: PageProps<"/shop/[category]/[sub]">) {
    const { category, sub } = await params;
    return parseProductId(sub) ? productMetadata({ category, product: sub }) : categoryMetadata({ category, sub });
}

export default function SubCategoryPage({ params, searchParams }: PageProps<"/shop/[category]/[sub]">) {
    return (
        <main className="flex-1">
            <Suspense fallback={<CategorySkeleton />}>
                {Promise.all([params, searchParams]).then(([{ category, sub }, sp]) =>
                    parseProductId(sub) ? (
                        <Suspense fallback={<ProductSkeleton />}>
                            <ProductView route={{ category, product: sub }} />
                        </Suspense>
                    ) : (
                        <CategoryView params={{ category, sub }} searchParams={sp} />
                    ),
                )}
            </Suspense>
        </main>
    );
}
