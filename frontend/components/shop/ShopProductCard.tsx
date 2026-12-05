import Link from "next/link";
import type { ShopProduct } from "@/lib/catalog";
import { productHref } from "@/lib/shop-links";
import { sized } from "@/lib/cloudinary";
import { formatPrice } from "@/lib/home-data";
import { cn } from "@/lib/utils";
import WishlistButton from "@/components/shop/WishlistButton";

const TAG_LABEL: Record<NonNullable<ShopProduct["tag"]>, string> = {
    NEW: "New",
    BESTSELLER: "Bestseller",
    FEW_LEFT: "Few left",
};

type Props = {
    product: Pick<ShopProduct, "id" | "slug" | "name" | "price" | "mrp" | "tag" | "totalStock" | "image" | "hoverImage" | "category" | "subCategory">;
    priority?: boolean;
    children?: React.ReactNode; // extra actions, e.g. "Remove" on the wishlist page
};

// Catalogue card for /shop pages. Prices arrive in paise. Swaps to the second photo on hover.
export default function ShopProductCard({ product, priority, children }: Props) {
    const price = product.price / 100;
    const mrp = product.mrp / 100;
    const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
    const soldOut = product.totalStock === 0;
    const tag = soldOut ? "Sold out" : product.tag && TAG_LABEL[product.tag];

    return (
        <article className="group relative">
            <Link href={productHref(product)} className="block">
                <div className="relative aspect-3/4 overflow-hidden bg-neutral-100">
                    {product.image && (
                        /* eslint-disable-next-line @next/next/no-img-element -- Cloudinary URL */
                        <img
                            src={sized(product.image.url, 600)}
                            alt={product.image.alt ?? product.name}
                            loading={priority ? "eager" : "lazy"}
                            className={cn(
                                "absolute inset-0 size-full object-cover transition duration-700 ease-out group-hover:scale-[1.03]",
                                product.hoverImage && "group-hover:opacity-0",
                                soldOut && "opacity-60",
                            )}
                        />
                    )}
                    {product.hoverImage && (
                        /* eslint-disable-next-line @next/next/no-img-element -- Cloudinary URL */
                        <img
                            src={sized(product.hoverImage.url, 600)}
                            alt=""
                            loading="lazy"
                            className="absolute inset-0 size-full scale-[1.03] object-cover opacity-0 transition duration-700 ease-out group-hover:scale-100 group-hover:opacity-100"
                        />
                    )}
                    {/* Quiet "view" cue that slides up on hover */}
                    <span className="absolute inset-x-3 bottom-3 translate-y-2 bg-white/90 py-2 text-center font-mono text-[10px] tracking-[0.25em] uppercase opacity-0 backdrop-blur transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                        View product
                    </span>
                </div>
                <div className="mt-3 space-y-1">
                    <h3 className="truncate text-sm underline-offset-4 group-hover:underline">{product.name}</h3>
                    <p className="flex items-baseline gap-2 font-mono text-sm">
                        <span className="font-semibold">{formatPrice(price)}</span>
                        {discount > 0 && (
                            <>
                                <span className="text-xs text-neutral-500 line-through">{formatPrice(mrp)}</span>
                                <span className="text-xs font-semibold text-brand">{discount}% off</span>
                            </>
                        )}
                    </p>
                </div>
            </Link>

            {tag && (
                <span
                    className={cn(
                        "absolute top-2 left-2 px-2 py-1 font-mono text-[10px] tracking-widest uppercase",
                        soldOut ? "bg-white text-neutral-950" : "bg-neutral-950 text-cream",
                    )}
                >
                    {tag}
                </span>
            )}
            <WishlistButton productId={product.id} name={product.name} className="absolute top-1.5 right-1.5" />
            {children}
        </article>
    );
}
