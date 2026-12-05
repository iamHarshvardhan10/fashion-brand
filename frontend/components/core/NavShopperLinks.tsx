"use client";

import Link from "next/link";
import { HeartIcon, ShoppingBagIcon, UserIcon } from "lucide-react";
import { STORE_LOGIN_PATH } from "@/lib/access";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { useShopper } from "@/components/providers/ShopperProvider";

const iconLink = buttonVariants({ variant: "ghost", size: "icon-lg" });

export function WishlistNavLink() {
    return (
        <Link href="/wishlist" aria-label="Wishlist" className={cn(iconLink, "hidden sm:inline-flex")}>
            <HeartIcon className="size-5" />
        </Link>
    );
}

// Signed-out shoppers go straight to sign in
export function AccountNavLink() {
    const { status } = useShopper();
    return (
        <Link
            href={status === "signed-in" ? "/wishlist" : STORE_LOGIN_PATH}
            aria-label={status === "signed-in" ? "Your account" : "Sign in"}
            className={cn(iconLink, "relative hidden sm:inline-flex")}
        >
            <UserIcon className="size-5" />
            {status === "signed-in" && <span className="absolute top-2 right-2 size-1.5 rounded-full bg-emerald-600" />}
        </Link>
    );
}

export function BagNavLink() {
    const { cartCount } = useShopper();
    return (
        <Link href="/bag" aria-label={`Bag, ${cartCount} ${cartCount === 1 ? "item" : "items"}`} className={cn(iconLink, "relative")}>
            <ShoppingBagIcon className="size-5" />
            {cartCount > 0 && (
                <span
                    key={cartCount} // replays the pop animation whenever the count changes
                    className="absolute -top-0.5 -right-0.5 flex h-4.5 min-w-4.5 animate-in items-center justify-center rounded-full bg-brand px-1 font-mono text-[10px] text-cream duration-300 zoom-in-50"
                >
                    {cartCount > 99 ? "99+" : cartCount}
                </span>
            )}
        </Link>
    );
}
