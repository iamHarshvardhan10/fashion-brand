"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { STORE_LOGIN_PATH } from "@/lib/access";
import {
    fetchCartCount,
    fetchWishlistIds,
    removeFromWishlist,
    saveToWishlist,
} from "@/services/operations/shopperAPI";
import { ApiError } from "@/utils/apiError";

type Status = "loading" | "guest" | "signed-in";

type ShopperContext = {
    status: Status;
    cartCount: number;
    setCartCount: (count: number) => void;
    isWishlisted: (productId: string) => boolean;
    // Saves or removes; sends guests to sign in. Resolves to the new state (null = not signed in).
    toggleWishlist: (productId: string) => Promise<boolean | null>;
    setWishlisted: (productId: string, saved: boolean) => void;
    // Sends a guest to sign in and back to this page
    requireSignIn: () => void;
    // Re-read the session (after signing in or out)
    refresh: () => Promise<void>;
};

const Context = createContext<ShopperContext | null>(null);

const isUnauthorized = (error: unknown) => error instanceof ApiError && (error.status === 401 || error.status === 403);

// Storefront-wide state for the signed-in shopper: bag count for the navbar and saved product ids
// for every heart button. Bag and wishlist are only available to signed-in shoppers.
export default function ShopperProvider({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const [status, setStatus] = useState<Status>("loading");
    const [cartCount, setCartCount] = useState(0);
    const [wishlist, setWishlist] = useState<Set<string>>(() => new Set());

    const refresh = useCallback(async () => {
        try {
            const [count, ids] = await Promise.all([fetchCartCount(), fetchWishlistIds()]);
            setCartCount(count);
            setWishlist(new Set(ids));
            setStatus("signed-in");
        } catch {
            // 401 = signed out; an unreachable API is treated the same so buttons still lead to sign-in
            setCartCount(0);
            setWishlist(new Set());
            setStatus("guest");
        }
    }, []);

    useEffect(() => {
        // Initial session check; setState happens after the fetch resolves
        // eslint-disable-next-line react-hooks/set-state-in-effect
        refresh();
    }, [refresh]);

    const requireSignIn = useCallback(() => {
        const here = pathname + window.location.search;
        router.push(`${STORE_LOGIN_PATH}?next=${encodeURIComponent(here)}`);
    }, [pathname, router]);

    const setWishlisted = useCallback((productId: string, saved: boolean) => {
        setWishlist((prev) => {
            const next = new Set(prev);
            if (saved) next.add(productId);
            else next.delete(productId);
            return next;
        });
    }, []);

    const toggleWishlist = useCallback(
        async (productId: string) => {
            if (status !== "signed-in") {
                requireSignIn();
                return null;
            }
            const saved = !wishlist.has(productId);
            setWishlisted(productId, saved); // optimistic
            try {
                await (saved ? saveToWishlist(productId) : removeFromWishlist(productId));
                return saved;
            } catch (error) {
                setWishlisted(productId, !saved);
                if (isUnauthorized(error)) {
                    setStatus("guest");
                    requireSignIn();
                    return null;
                }
                throw error;
            }
        },
        [status, wishlist, requireSignIn, setWishlisted],
    );

    const value = useMemo<ShopperContext>(
        () => ({
            status,
            cartCount,
            setCartCount,
            isWishlisted: (id) => wishlist.has(id),
            toggleWishlist,
            setWishlisted,
            requireSignIn,
            refresh,
        }),
        [status, cartCount, wishlist, toggleWishlist, setWishlisted, requireSignIn, refresh],
    );

    return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useShopper() {
    const context = useContext(Context);
    if (!context) throw new Error("useShopper must be used inside <ShopperProvider>");
    return context;
}
