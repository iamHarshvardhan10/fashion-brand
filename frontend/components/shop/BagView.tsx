"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, HeartIcon, Loader2Icon, LockIcon, MinusIcon, PlusIcon, ShoppingBagIcon, TruckIcon, XIcon } from "lucide-react";
import { productHref, SHOP_PATH } from "@/lib/shop-links";
import { FREE_SHIPPING_THRESHOLD, shippingFor } from "@/lib/checkout";
import { sized } from "@/lib/cloudinary";
import { formatPrice } from "@/lib/home-data";
import { cn } from "@/lib/utils";
import { removeCartItem, saveToWishlist, updateCartItem, type Cart, type CartLine } from "@/services/operations/shopperAPI";
import { errorMessage } from "@/utils/apiError";
import { useShopper } from "@/components/providers/ShopperProvider";

const rupees = (paise: number) => paise / 100;

export default function BagView({ initialCart }: { initialCart: Cart }) {
    const shopper = useShopper();
    const [cart, setCart] = useState(initialCart);
    const [busy, setBusy] = useState<string | null>(null); // item id being changed
    const [error, setError] = useState<string | null>(null);

    const apply = async (itemId: string, action: () => Promise<Cart>) => {
        setBusy(itemId);
        setError(null);
        try {
            const next = await action();
            setCart(next);
            shopper.setCartCount(next.count);
        } catch (err) {
            setError(errorMessage(err, "Could not update your bag"));
        } finally {
            setBusy(null);
        }
    };

    const moveToWishlist = (line: CartLine) =>
        apply(line.id, async () => {
            await saveToWishlist(line.product.id);
            shopper.setWishlisted(line.product.id, true);
            return removeCartItem(line.id);
        });

    if (!cart.items.length) {
        return (
            <div className="flex flex-col items-center px-4 py-24 text-center">
                <span className="flex size-20 items-center justify-center rounded-full bg-cream">
                    <ShoppingBagIcon className="size-8 text-brand" strokeWidth={1.5} />
                </span>
                <h1 className="mt-6 font-display text-5xl leading-none font-black uppercase font-stretch-75%">Your bag is empty</h1>
                <p className="mt-3 max-w-sm text-sm text-neutral-600">Find something you love and it&apos;ll wait for you here.</p>
                <div className="mt-8 flex gap-3">
                    <Link href={SHOP_PATH} className="group flex items-center gap-2 bg-neutral-950 px-6 py-3 font-mono text-xs tracking-[0.2em] text-cream uppercase hover:bg-brand">
                        Start shopping <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                    <Link href="/wishlist" className="border border-neutral-950 px-6 py-3 font-mono text-xs tracking-[0.2em] uppercase hover:bg-neutral-950 hover:text-cream">
                        Wishlist
                    </Link>
                </div>
            </div>
        );
    }

    const subtotal = rupees(cart.subtotal);
    const mrpTotal = rupees(cart.mrpTotal);
    const shipping = shippingFor(subtotal);
    const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);
    const blocked = cart.items.filter((l) => !l.available || l.quantity > l.maxQuantity);

    return (
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:px-8 md:py-12 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
            <div>
                <div className="mb-6 flex items-end justify-between">
                    <h1 className="font-display text-5xl leading-none font-black tracking-tight uppercase font-stretch-75% md:text-6xl">Your bag</h1>
                    <p className="font-mono text-xs tracking-[0.2em] text-neutral-500 uppercase">
                        {cart.count} {cart.count === 1 ? "item" : "items"}
                    </p>
                </div>

                {/* Free-shipping progress */}
                <div className="mb-6 border border-neutral-200 bg-cream/60 p-4">
                    <p className="flex items-center gap-2 text-sm">
                        <TruckIcon className="size-4 text-brand" />
                        {shipping ? (
                            <>Add <strong>{formatPrice(FREE_SHIPPING_THRESHOLD - subtotal)}</strong> more for free shipping</>
                        ) : (
                            <>You&apos;ve unlocked <strong>free shipping</strong></>
                        )}
                    </p>
                    <div className="mt-3 h-1 overflow-hidden bg-neutral-200">
                        <div className="h-full bg-brand transition-[width] duration-700" style={{ width: `${progress}%` }} />
                    </div>
                </div>

                {error && <p role="alert" className="mb-4 border-l-2 border-brand bg-brand/5 px-3 py-2 text-sm text-brand">{error}</p>}

                <ul className="divide-y border-y">
                    {cart.items.map((line) => {
                        const href = productHref(line.product);
                        const over = line.available && line.quantity > line.maxQuantity;
                        const discount = line.unitMrp > line.unitPrice ? Math.round(((line.unitMrp - line.unitPrice) / line.unitMrp) * 100) : 0;
                        return (
                            <li key={line.id} className={cn("flex gap-4 py-5 transition-opacity md:gap-6", busy === line.id && "opacity-50")}>
                                <Link href={href} className="relative block w-24 shrink-0 overflow-hidden bg-neutral-100 md:w-32">
                                    {line.product.image && (
                                        /* eslint-disable-next-line @next/next/no-img-element -- Cloudinary URL */
                                        <img src={sized(line.product.image.url, 300)} alt={line.product.name} className={cn("aspect-3/4 w-full object-cover", !line.available && "grayscale")} />
                                    )}
                                </Link>
                                <div className="flex min-w-0 flex-1 flex-col">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="font-mono text-[10px] tracking-[0.2em] text-neutral-500 uppercase">{line.product.subCategory?.name ?? line.product.category.name}</p>
                                            <Link href={href} className="mt-1 block text-sm font-semibold hover:underline md:text-base">{line.product.name}</Link>
                                            <p className="mt-1 font-mono text-[11px] tracking-wider text-neutral-500 uppercase">
                                                Size {line.variant.size}{line.variant.color && ` · ${line.variant.color}`}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            aria-label={`Remove ${line.product.name}`}
                                            disabled={busy !== null}
                                            onClick={() => apply(line.id, () => removeCartItem(line.id))}
                                            className="flex size-8 shrink-0 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-950"
                                        >
                                            <XIcon className="size-4" />
                                        </button>
                                    </div>

                                    {!line.available ? (
                                        <p className="mt-2 text-xs font-medium text-brand">Sold out — remove it to check out</p>
                                    ) : over ? (
                                        <p className="mt-2 text-xs font-medium text-brand">Only {line.maxQuantity} left — lower the quantity to check out</p>
                                    ) : line.variant.stock <= 3 ? (
                                        <p className="mt-2 text-xs text-brand">Only {line.variant.stock} left</p>
                                    ) : null}

                                    <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-4">
                                        <div className="flex items-center gap-4">
                                            {line.available && (
                                                <div className="flex h-9 items-center border border-neutral-300" role="group" aria-label="Quantity">
                                                    <button type="button" aria-label="Decrease quantity" disabled={busy !== null || line.quantity <= 1} onClick={() => apply(line.id, () => updateCartItem(line.id, line.quantity - 1))} className="flex h-full w-9 items-center justify-center hover:bg-neutral-100 disabled:text-neutral-300">
                                                        <MinusIcon className="size-3" />
                                                    </button>
                                                    <span className="w-7 text-center font-mono text-xs tabular-nums">
                                                        {busy === line.id ? <Loader2Icon className="mx-auto size-3 animate-spin" /> : line.quantity}
                                                    </span>
                                                    <button type="button" aria-label="Increase quantity" disabled={busy !== null || line.quantity >= line.maxQuantity} onClick={() => apply(line.id, () => updateCartItem(line.id, line.quantity + 1))} className="flex h-full w-9 items-center justify-center hover:bg-neutral-100 disabled:text-neutral-300">
                                                        <PlusIcon className="size-3" />
                                                    </button>
                                                </div>
                                            )}
                                            <button type="button" disabled={busy !== null} onClick={() => moveToWishlist(line)} className="flex items-center gap-1.5 font-mono text-[11px] tracking-[0.15em] text-neutral-600 uppercase hover:text-brand">
                                                <HeartIcon className="size-3.5" /> Save for later
                                            </button>
                                        </div>
                                        <div className="text-right font-mono">
                                            <p className="text-sm font-semibold">{formatPrice(rupees(line.unitPrice * line.quantity))}</p>
                                            {discount > 0 && (
                                                <p className="text-[11px]">
                                                    <span className="text-neutral-400 line-through">{formatPrice(rupees(line.unitMrp * line.quantity))}</span>{" "}
                                                    <span className="text-brand">{discount}% off</span>
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            </div>

            {/* Summary */}
            <aside className="border border-neutral-200 bg-white lg:sticky lg:top-[calc(var(--header-height)+1.5rem)]">
                <p className="border-b px-5 py-4 font-mono text-xs tracking-[0.2em] uppercase">Price details</p>
                <dl className="space-y-3 p-5 text-sm">
                    <div className="flex justify-between"><dt className="text-neutral-600">Total MRP</dt><dd className="font-mono">{formatPrice(mrpTotal)}</dd></div>
                    {mrpTotal > subtotal && (
                        <div className="flex justify-between text-emerald-700"><dt>Discount on MRP</dt><dd className="font-mono">−{formatPrice(mrpTotal - subtotal)}</dd></div>
                    )}
                    <div className={cn("flex justify-between", !shipping && "text-emerald-700")}>
                        <dt className={cn(shipping && "text-neutral-600")}>Shipping</dt>
                        <dd className="font-mono">{shipping ? formatPrice(shipping) : "Free"}</dd>
                    </div>
                    <div className="flex items-baseline justify-between border-t border-dashed pt-4">
                        <dt className="font-mono text-xs tracking-[0.2em] uppercase">Total</dt>
                        <dd className="font-mono text-2xl font-semibold">{formatPrice(subtotal + shipping)}</dd>
                    </div>
                </dl>
                <div className="px-5 pb-5">
                    {blocked.length > 0 ? (
                        <p className="mb-3 text-xs text-brand">Fix the highlighted {blocked.length === 1 ? "item" : "items"} to check out.</p>
                    ) : mrpTotal > subtotal ? (
                        <p className="mb-3 bg-emerald-50 px-3 py-2 text-center text-xs font-medium text-emerald-800">You&apos;re saving {formatPrice(mrpTotal - subtotal)}</p>
                    ) : null}
                    <Link
                        href="/checkout?from=bag"
                        aria-disabled={blocked.length > 0}
                        onClick={(e) => blocked.length > 0 && e.preventDefault()}
                        className={cn(
                            "flex h-14 items-center justify-center gap-2 font-mono text-xs font-semibold tracking-[0.25em] text-cream uppercase transition-colors",
                            blocked.length ? "cursor-not-allowed bg-neutral-300" : "bg-brand hover:bg-[#651f12]",
                        )}
                    >
                        <LockIcon className="size-4" /> Checkout
                    </Link>
                    <Link href={SHOP_PATH} className="mt-3 block text-center font-mono text-[11px] tracking-[0.15em] text-neutral-500 uppercase underline underline-offset-4 hover:text-neutral-950">
                        Continue shopping
                    </Link>
                </div>
            </aside>
        </div>
    );
}
