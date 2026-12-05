import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { STORE_LOGIN_PATH } from "@/lib/access";
import { getAsShopper } from "@/lib/customer";
import type { Cart } from "@/services/operations/shopperAPI";
import BagView from "@/components/shop/BagView";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default function BagPage() {
    return (
        <main className="flex-1">
            <Suspense fallback={<Loading />}>
                <Bag />
            </Suspense>
        </main>
    );
}

// Signed-in shoppers only
async function Bag() {
    const cart = await getAsShopper<Cart>("/cart");
    if (!cart) redirect(`${STORE_LOGIN_PATH}?next=${encodeURIComponent("/bag")}`);
    return <BagView initialCart={cart} />;
}

function Loading() {
    return (
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:px-8 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-4">
                <Skeleton className="h-14 w-60 rounded-none" />
                {Array.from({ length: 3 }, (_, i) => (
                    <Skeleton key={i} className="h-40 rounded-none" />
                ))}
            </div>
            <Skeleton className="h-80 rounded-none" />
        </div>
    );
}
