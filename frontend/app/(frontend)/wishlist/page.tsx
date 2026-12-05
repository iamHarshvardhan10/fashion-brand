import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { STORE_LOGIN_PATH } from "@/lib/access";
import { getAsShopper } from "@/lib/customer";
import type { WishlistProduct } from "@/services/operations/shopperAPI";
import WishlistView from "@/components/shop/WishlistView";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default function WishlistPage() {
    return (
        <main className="flex-1">
            <Suspense fallback={<Loading />}>
                <Wishlist />
            </Suspense>
        </main>
    );
}

// Signed-in shoppers only
async function Wishlist() {
    const items = await getAsShopper<WishlistProduct[]>("/wishlist");
    if (!items) redirect(`${STORE_LOGIN_PATH}?next=${encodeURIComponent("/wishlist")}`);
    return <WishlistView initialItems={items} />;
}

function Loading() {
    return (
        <div className="grid grid-cols-2 gap-x-3 gap-y-10 px-4 py-12 md:grid-cols-3 md:px-8 lg:grid-cols-4 lg:gap-x-5">
            {Array.from({ length: 8 }, (_, i) => (
                <Skeleton key={i} className="aspect-3/4 rounded-none" />
            ))}
        </div>
    );
}
