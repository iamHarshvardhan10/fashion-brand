import { Suspense } from "react";
import CategoryView, { CategorySkeleton, categoryMetadata } from "@/components/shop/CategoryView";

export async function generateMetadata({ params }: PageProps<"/shop/[category]">) {
    return categoryMetadata(await params);
}

// Params and ?sort/?page are request data, so the listing streams in behind a skeleton
export default function CategoryPage({ params, searchParams }: PageProps<"/shop/[category]">) {
    return (
        <main className="flex-1">
            <Suspense fallback={<CategorySkeleton />}>
                {Promise.all([params, searchParams]).then(([p, sp]) => (
                    <CategoryView params={p} searchParams={sp} />
                ))}
            </Suspense>
        </main>
    );
}
