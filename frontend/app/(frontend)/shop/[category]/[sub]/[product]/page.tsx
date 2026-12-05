import { Suspense } from "react";
import ProductView, { productMetadata } from "@/components/product/ProductView";
import ProductSkeleton from "@/components/product/ProductSkeleton";

// /shop/shirts/casual-shirts/striped-relaxed-shirt-<id>
export async function generateMetadata({ params }: PageProps<"/shop/[category]/[sub]/[product]">) {
    return productMetadata(await params);
}

export default function ProductPage({ params }: PageProps<"/shop/[category]/[sub]/[product]">) {
    return (
        <main className="flex-1">
            <Suspense fallback={<ProductSkeleton />}>
                {params.then((route) => (
                    <ProductView route={route} />
                ))}
            </Suspense>
        </main>
    );
}
