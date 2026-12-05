"use client";

import Link from "next/link";
import { ArrowRightIcon, HeartIcon } from "lucide-react";
import { SHOP_PATH } from "@/lib/shop-links";
import type { WishlistProduct } from "@/services/operations/shopperAPI";
import { useShopper } from "@/components/providers/ShopperProvider";
import ShopProductCard from "@/components/shop/ShopProductCard";

export default function WishlistView({ initialItems }: { initialItems: WishlistProduct[] }) {
    const shopper = useShopper();
    // Un-hearting a card removes it from the page straight away
    const items = shopper.status === "signed-in" ? initialItems.filter((p) => shopper.isWishlisted(p.id)) : initialItems;

    return (
        <div className="px-4 py-8 md:px-8 md:py-12">
            <div className="mb-8 flex items-end justify-between gap-4">
                <div>
                    <p className="font-mono text-xs tracking-[0.2em] text-brand uppercase">Saved for later</p>
                    <h1 className="mt-2 font-display text-5xl leading-none font-black tracking-tight uppercase font-stretch-75% md:text-6xl">Wishlist</h1>
                </div>
                <p className="font-mono text-xs tracking-[0.2em] text-neutral-500 uppercase">
                    {items.length} {items.length === 1 ? "item" : "items"}
                </p>
            </div>

            {items.length ? (
                <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-5">
                    {items.map((product) => (
                        <li key={product.id}>
                            <ShopProductCard product={product}>
                                <button
                                    type="button"
                                    onClick={() => shopper.toggleWishlist(product.id).catch(() => {})}
                                    className="mt-3 w-full border border-neutral-300 py-2 font-mono text-[11px] tracking-[0.15em] uppercase transition-colors hover:border-neutral-950"
                                >
                                    Remove
                                </button>
                            </ShopProductCard>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="flex flex-col items-center py-20 text-center">
                    <span className="flex size-20 items-center justify-center rounded-full bg-cream">
                        <HeartIcon className="size-8 text-brand" strokeWidth={1.5} />
                    </span>
                    <h2 className="mt-6 font-display text-4xl leading-none font-black uppercase font-stretch-75%">Nothing saved yet</h2>
                    <p className="mt-3 max-w-sm text-sm text-neutral-600">Tap the heart on any product to keep it here for later.</p>
                    <Link href={SHOP_PATH} className="group mt-8 flex items-center gap-2 bg-neutral-950 px-6 py-3 font-mono text-xs tracking-[0.2em] text-cream uppercase hover:bg-brand">
                        Explore the shop <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                </div>
            )}
        </div>
    );
}
