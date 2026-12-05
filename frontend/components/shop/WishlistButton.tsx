"use client";

import { useState } from "react";
import { HeartIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useShopper } from "@/components/providers/ShopperProvider";

// Heart on product cards. Signed-out shoppers are sent to sign in and brought back.
export default function WishlistButton({ productId, name, className }: { productId: string; name: string; className?: string }) {
    const { isWishlisted, toggleWishlist } = useShopper();
    const [pop, setPop] = useState(0);
    const saved = isWishlisted(productId);

    return (
        <button
            type="button"
            aria-pressed={saved}
            aria-label={saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
            onClick={async () => {
                const result = await toggleWishlist(productId).catch(() => null);
                if (result) setPop((n) => n + 1);
            }}
            className={cn(
                "flex size-9 items-center justify-center rounded-full bg-white/85 backdrop-blur transition-colors hover:bg-white",
                className,
            )}
        >
            <HeartIcon
                key={pop} // replays the pop when an item is saved
                className={cn("size-4 transition-colors", saved ? "animate-in fill-brand text-brand duration-300 zoom-in-50" : "text-neutral-800")}
            />
        </button>
    );
}
