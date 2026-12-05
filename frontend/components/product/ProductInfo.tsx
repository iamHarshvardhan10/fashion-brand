"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Accordion } from "@base-ui/react/accordion";
import {
    BanknoteIcon,
    CheckIcon,
    ChevronDownIcon,
    HeartIcon,
    LinkIcon,
    Loader2Icon,
    LockIcon,
    MapPinIcon,
    MessageCircleIcon,
    MinusIcon,
    PlusIcon,
    RefreshCcwIcon,
    Share2Icon,
    ShoppingBagIcon,
    TruckIcon,
    ZapIcon,
} from "lucide-react";
import { checkoutHref, FREE_SHIPPING_THRESHOLD, MAX_QUANTITY, maxQuantity } from "@/lib/checkout";
import { formatPrice } from "@/lib/home-data";
import type { ProductDetail } from "@/lib/product-data";
import { cn } from "@/lib/utils";
import { addToCart as addToCartApi } from "@/services/operations/shopperAPI";
import { ApiError, errorMessage } from "@/utils/apiError";
import { useShopper } from "@/components/providers/ShopperProvider";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const LOW_STOCK = 3;

export default function ProductInfo({ product }: { product: ProductDetail }) {
    const router = useRouter();
    const shopper = useShopper();
    const [size, setSize] = useState<string | null>(null);
    const [sizeError, setSizeError] = useState(false);
    const [quantity, setQuantity] = useState(1);
    const [adding, setAdding] = useState(false);
    const [added, setAdded] = useState<string | null>(null); // confirmation text after adding to bag
    const [buying, setBuying] = useState(false);
    const [notice, setNotice] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const [pincode, setPincode] = useState("");
    const [delivery, setDelivery] = useState<{ ok: boolean; text: string } | null>(null);

    const discount = product.mrp > product.price ? Math.round(((product.mrp - product.price) / product.mrp) * 100) : 0;
    const selected = product.sizes.find((s) => s.label === size);
    const maxQty = selected?.stock !== undefined ? maxQuantity(selected.stock, product.maxPerOrder) : MAX_QUANTITY;
    const returnDays = product.returnWindowDays ?? 15;
    const soldOut = product.sizes.length > 0 && product.sizes.every((s) => !s.inStock);

    const pickSize = (label: string) => {
        setSize(label);
        setSizeError(false);
        setNotice(null);
        setAdded(null);
        const stock = product.sizes.find((s) => s.label === label)?.stock;
        if (stock !== undefined) setQuantity((q) => Math.max(1, Math.min(q, maxQuantity(stock, product.maxPerOrder))));
    };

    // Both buttons need a size first; scroll the picker into view if it's missing
    const requireSize = () => {
        if (selected) return true;
        setSizeError(true);
        document.getElementById("size-picker")?.scrollIntoView({ behavior: "smooth", block: "center" });
        return false;
    };

    // Live products only: the built-in samples have no variant ids
    const purchasable = () => {
        if (product.checkoutId && selected?.variantId) return true;
        setNotice("This is a sample product and can't be bought online.");
        return false;
    };

    const wishlisted = product.checkoutId ? shopper.isWishlisted(product.checkoutId) : false;

    const toggleWishlist = async () => {
        setNotice(null);
        if (!product.checkoutId) {
            setNotice("This is a sample product and can't be saved.");
            return;
        }
        try {
            await shopper.toggleWishlist(product.checkoutId); // sends guests to sign in
        } catch (error) {
            setNotice(errorMessage(error, "Could not update your wishlist"));
        }
    };

    const addToCart = async () => {
        setNotice(null);
        if (!requireSize() || !purchasable()) return;
        if (shopper.status !== "signed-in") {
            shopper.requireSignIn();
            return;
        }
        setAdding(true);
        try {
            const cart = await addToCartApi(selected!.variantId!, quantity);
            shopper.setCartCount(cart.count);
            setAdded(cart.added < quantity ? `Added ${cart.added} — that's the most you can buy` : "Added to your bag");
        } catch (error) {
            if (error instanceof ApiError && error.status === 401) shopper.requireSignIn();
            else setNotice(errorMessage(error, "Could not add to your bag"));
        } finally {
            setAdding(false);
        }
    };

    const buyNow = () => {
        setNotice(null);
        if (!requireSize() || !purchasable()) return;
        setBuying(true);
        router.push(checkoutHref({ productId: product.checkoutId!, variantId: selected!.variantId!, quantity }));
    };

    const checkPincode = (e: React.FormEvent) => {
        e.preventDefault();
        if (!/^[1-9]\d{5}$/.test(pincode)) {
            setDelivery({ ok: false, text: "Enter a valid 6-digit pincode." });
            return;
        }
        // TODO: call the serviceability API
        const eta = new Date();
        eta.setDate(eta.getDate() + 4);
        setDelivery({
            ok: true,
            text: `Delivery by ${eta.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}${product.codAvailable === false ? "" : " · Cash on delivery available"}`,
        });
    };

    const copyLink = async () => {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const nativeShare = () => {
        if (navigator.share) navigator.share({ title: product.name, url: window.location.href }).catch(() => {});
        else copyLink();
    };

    const perks = [
        { icon: TruckIcon, title: "Free shipping", text: `On orders over ${formatPrice(FREE_SHIPPING_THRESHOLD)}` },
        returnDays > 0
            ? { icon: RefreshCcwIcon, title: `${returnDays}-day returns`, text: "Easy returns & exchanges" }
            : { icon: RefreshCcwIcon, title: "Final sale", text: "Not eligible for returns" },
        product.codAvailable === false
            ? { icon: LockIcon, title: "Secure payments", text: "UPI, cards & net banking" }
            : { icon: BanknoteIcon, title: "Cash on delivery", text: "Pay when it arrives" },
    ];

    return (
        <div className="space-y-7">
            {/* Eyebrow: category + tag, share on the right */}
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <Link
                        href={product.categoryHref}
                        className="font-mono text-[11px] tracking-[0.25em] text-brand uppercase underline-offset-4 hover:underline"
                    >
                        {product.categoryLabel}
                    </Link>
                    {product.tag && (
                        <span className="bg-neutral-950 px-2 py-0.5 font-mono text-[10px] tracking-widest text-cream uppercase">
                            {product.tag}
                        </span>
                    )}
                </div>
                <div className="flex items-center">
                    {copied && <span className="mr-1 font-mono text-[10px] tracking-widest text-brand uppercase">Copied</span>}
                    <IconAction label="Share on WhatsApp" href={`https://wa.me/?text=${encodeURIComponent(product.name)}`}>
                        <MessageCircleIcon className="size-4" />
                    </IconAction>
                    <IconAction label="Copy link" onClick={copyLink}>
                        {copied ? <CheckIcon className="size-4 text-brand" /> : <LinkIcon className="size-4" />}
                    </IconAction>
                    <IconAction label="More share options" onClick={nativeShare}>
                        <Share2Icon className="size-4" />
                    </IconAction>
                </div>
            </div>

            {/* Title + price */}
            <div className="-mt-3">
                <h1 className="font-display text-4xl leading-[0.9] font-black tracking-tight uppercase font-stretch-75% md:text-5xl">
                    {product.name}
                </h1>
                <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 font-mono">
                    <span className="text-3xl font-semibold">{formatPrice(product.price)}</span>
                    {discount > 0 && (
                        <>
                            <span className="text-sm text-neutral-400 line-through">MRP {formatPrice(product.mrp)}</span>
                            <span className="bg-brand px-2 py-1 text-[11px] font-semibold tracking-wider text-cream">{discount}% OFF</span>
                        </>
                    )}
                </div>
                <p className="mt-2 text-xs text-neutral-500">
                    Inclusive of all taxes
                    {discount > 0 && (
                        <span className="text-emerald-700"> · You save {formatPrice(product.mrp - product.price)}</span>
                    )}
                </p>
            </div>

            {/* Size */}
            <div id="size-picker" className="scroll-mt-32">
                <div className="mb-3 flex items-center justify-between">
                    <p className={cn("font-mono text-xs tracking-[0.2em] uppercase", sizeError ? "text-brand" : "text-neutral-950")}>
                        {sizeError ? "Please select a size" : size ? <>Size <span className="text-neutral-500">— {size}</span></> : "Select size"}
                    </p>
                    <SizeChart sizes={product.sizes.map((s) => s.label)} />
                </div>
                <div role="radiogroup" aria-label="Size" className={cn("flex flex-wrap gap-2", sizeError && "animate-[shake_0.35s]")}>
                    {product.sizes.map((s) => {
                        const low = s.inStock && s.stock !== undefined && s.stock <= LOW_STOCK;
                        return (
                            <button
                                key={s.label}
                                type="button"
                                role="radio"
                                aria-checked={size === s.label}
                                disabled={!s.inStock}
                                onClick={() => pickSize(s.label)}
                                className={cn(
                                    "relative h-12 min-w-14 border px-3 font-mono text-xs transition-all duration-200",
                                    size === s.label
                                        ? "border-neutral-950 bg-neutral-950 text-cream"
                                        : "border-neutral-300 bg-white hover:-translate-y-0.5 hover:border-neutral-950",
                                    sizeError && size !== s.label && "border-brand/50",
                                    "disabled:cursor-not-allowed disabled:border-neutral-200 disabled:bg-neutral-50 disabled:text-neutral-300 disabled:line-through disabled:hover:translate-y-0",
                                )}
                            >
                                {s.label}
                                {low && <span className="absolute -top-1 -right-1 size-2 rounded-full bg-brand ring-2 ring-white" />}
                            </button>
                        );
                    })}
                </div>
                {selected?.stock !== undefined && selected.stock > 0 && selected.stock <= LOW_STOCK && (
                    <p className="mt-3 flex items-center gap-2 text-xs font-medium text-brand">
                        <span className="size-1.5 animate-pulse rounded-full bg-brand" />
                        Hurry, only {selected.stock} left in this size
                    </p>
                )}
            </div>

            {/* Quantity + actions */}
            <div className="space-y-3">
                <div className="flex gap-3">
                    <div className="flex h-13 items-center border border-neutral-300" aria-label="Quantity" role="group">
                        <button
                            type="button"
                            aria-label="Decrease quantity"
                            disabled={quantity <= 1}
                            onClick={() => setQuantity((q) => q - 1)}
                            className="flex h-full w-10 items-center justify-center transition-colors hover:bg-neutral-100 disabled:text-neutral-300 disabled:hover:bg-transparent"
                        >
                            <MinusIcon className="size-3.5" />
                        </button>
                        <span className="w-8 text-center font-mono text-sm tabular-nums" aria-live="polite">
                            {String(quantity).padStart(2, "0")}
                        </span>
                        <button
                            type="button"
                            aria-label="Increase quantity"
                            disabled={quantity >= maxQty}
                            onClick={() => setQuantity((q) => q + 1)}
                            className="flex h-full w-10 items-center justify-center transition-colors hover:bg-neutral-100 disabled:text-neutral-300 disabled:hover:bg-transparent"
                        >
                            <PlusIcon className="size-3.5" />
                        </button>
                    </div>
                    <button
                        type="button"
                        onClick={addToCart}
                        disabled={soldOut || adding}
                        className="flex h-13 flex-1 items-center justify-center gap-2 border border-neutral-950 font-mono text-xs tracking-[0.2em] uppercase transition-colors hover:bg-neutral-950 hover:text-cream disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        {adding ? <Loader2Icon className="size-4 animate-spin" /> : <ShoppingBagIcon className="size-4" />}
                        {adding ? "Adding…" : "Add to bag"}
                    </button>
                    <button
                        type="button"
                        aria-pressed={wishlisted}
                        aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
                        title={shopper.status === "guest" ? "Sign in to save to your wishlist" : undefined}
                        onClick={toggleWishlist}
                        className="flex size-13 shrink-0 items-center justify-center border border-neutral-300 transition-colors hover:border-neutral-950"
                    >
                        <HeartIcon className={cn("size-5 transition-transform", wishlisted && "scale-110 fill-brand text-brand")} />
                    </button>
                </div>

                <button
                    type="button"
                    onClick={buyNow}
                    disabled={soldOut || buying}
                    className="group relative flex h-14 w-full items-center justify-center gap-2 overflow-hidden bg-brand font-mono text-xs font-semibold tracking-[0.25em] text-cream uppercase transition-colors hover:bg-[#651f12] disabled:cursor-not-allowed disabled:bg-neutral-300"
                >
                    {/* Sheen sweeping across on hover */}
                    <span className="absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/15 transition-transform duration-700 group-hover:translate-x-[400%]" />
                    <ZapIcon className="size-4" />
                    {soldOut ? "Sold out" : buying ? "Taking you to checkout…" : "Buy now"}
                </button>

                {added && (
                    <div role="status" className="flex animate-in items-center justify-between gap-3 border border-emerald-200 bg-emerald-50 px-4 py-3 duration-300 fade-in slide-in-from-top-1">
                        <p className="flex items-center gap-2 text-sm text-emerald-800">
                            <CheckIcon className="size-4" />
                            {added}
                        </p>
                        <Link href="/bag" className="shrink-0 font-mono text-[11px] font-semibold tracking-[0.15em] text-emerald-900 uppercase underline underline-offset-4">
                            View bag
                        </Link>
                    </div>
                )}
                {notice && <p className="text-xs text-brand">{notice}</p>}
                {shopper.status === "guest" && (
                    <p className="text-center text-[11px] text-neutral-500">
                        <button type="button" onClick={shopper.requireSignIn} className="font-semibold text-neutral-950 underline underline-offset-4 hover:text-brand">
                            Sign in
                        </button>{" "}
                        to add to your bag or wishlist
                    </p>
                )}
                <p className="flex items-center justify-center gap-2 text-[11px] text-neutral-500">
                    <LockIcon className="size-3" />
                    Secure checkout · UPI · Cards · Net banking{product.codAvailable === false ? "" : " · COD"}
                </p>
            </div>

            {/* Perks */}
            <ul className="grid grid-cols-3 divide-x border-y border-neutral-200">
                {perks.map(({ icon: Icon, title, text }) => (
                    <li key={title} className="flex flex-col items-center gap-1.5 px-2 py-4 text-center">
                        <Icon className="size-5 text-neutral-700" strokeWidth={1.5} />
                        <p className="font-mono text-[10px] font-semibold tracking-[0.15em] uppercase">{title}</p>
                        <p className="hidden text-[11px] text-neutral-500 sm:block">{text}</p>
                    </li>
                ))}
            </ul>

            {/* Delivery */}
            <div>
                <p className="mb-3 font-mono text-xs tracking-[0.2em] uppercase">Check delivery</p>
                <form onSubmit={checkPincode} className="flex h-12 items-center border-b border-neutral-300 transition-colors focus-within:border-neutral-950">
                    <MapPinIcon className="size-4 shrink-0 text-neutral-500" />
                    <input
                        inputMode="numeric"
                        maxLength={6}
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                        placeholder="Enter your pincode"
                        aria-label="Pincode"
                        className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none"
                    />
                    <button type="submit" className="h-full px-1 font-mono text-xs font-semibold tracking-[0.2em] text-brand uppercase hover:underline">
                        Check
                    </button>
                </form>
                {delivery && (
                    <p className={cn("mt-2 flex items-center gap-2 text-xs", delivery.ok ? "text-emerald-700" : "text-brand")}>
                        {delivery.ok && <CheckIcon className="size-3.5" />}
                        {delivery.text}
                    </p>
                )}
            </div>

            {/* Details */}
            <Accordion.Root defaultValue={["details"]} className="border-t border-neutral-200">
                <AccordionSection value="details" title="Product details">
                    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3">
                        {product.details.map((d) => (
                            <div key={d.label} className="col-span-2 grid grid-cols-subgrid">
                                <dt className="font-mono text-[11px] tracking-wider text-neutral-500 uppercase">{d.label}</dt>
                                <dd className="text-neutral-800">
                                    {d.value.map((line) => (
                                        <span key={line} className="block">{line}</span>
                                    ))}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </AccordionSection>
                {product.description && (
                    <AccordionSection value="description" title="Description">
                        <p className="leading-relaxed">{product.description}</p>
                        {product.highlights.length > 0 && (
                            <ul className="mt-4 space-y-2">
                                {product.highlights.map((h) => (
                                    <li key={h} className="flex gap-2">
                                        <CheckIcon className="mt-0.5 size-4 shrink-0 text-brand" />
                                        {h}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </AccordionSection>
                )}
                <AccordionSection value="shipping" title="Shipping & returns">
                    <p>Free shipping on orders over {formatPrice(FREE_SHIPPING_THRESHOLD)}. Orders ship within 24–48 hours.</p>
                    <p className="mt-2">
                        {returnDays > 0
                            ? `Easy ${returnDays}-day returns and exchanges. Items must be unworn with tags attached.`
                            : "This item is final sale and can't be returned."}
                    </p>
                </AccordionSection>
            </Accordion.Root>

            {/* Mobile: price + Buy now stay in reach while scrolling */}
            <div data-sticky-buy className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
                <div className="min-w-0 flex-1 font-mono">
                    <p className="text-lg leading-none font-semibold">{formatPrice(product.price)}</p>
                    <p className="mt-1 truncate text-[10px] tracking-wider text-neutral-500 uppercase">
                        {size ? `Size ${size} · Qty ${quantity}` : "Select a size"}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={buyNow}
                    disabled={soldOut || buying}
                    className="flex h-12 items-center gap-2 bg-brand px-6 font-mono text-xs font-semibold tracking-[0.2em] text-cream uppercase disabled:bg-neutral-300"
                >
                    <ZapIcon className="size-4" />
                    {soldOut ? "Sold out" : "Buy now"}
                </button>
            </div>
        </div>
    );
}

function IconAction({ label, href, onClick, children }: { label: string; href?: string; onClick?: () => void; children: React.ReactNode }) {
    const className = "flex size-9 items-center justify-center rounded-full text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-950";
    return href ? (
        <a href={href} target="_blank" rel="noreferrer" aria-label={label} className={className}>
            {children}
        </a>
    ) : (
        <button type="button" onClick={onClick} aria-label={label} className={className}>
            {children}
        </button>
    );
}

function AccordionSection({ value, title, children }: { value: string; title: string; children: React.ReactNode }) {
    return (
        <Accordion.Item value={value} className="border-b border-neutral-200">
            <Accordion.Header>
                <Accordion.Trigger className="group flex w-full items-center justify-between py-5 text-left font-mono text-xs tracking-[0.2em] uppercase">
                    {title}
                    <ChevronDownIcon className="size-4 transition-transform duration-200 group-data-panel-open:rotate-180" />
                </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Panel className="h-(--accordion-panel-height) overflow-hidden text-sm text-neutral-600 transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0">
                <div className="pb-6">{children}</div>
            </Accordion.Panel>
        </Accordion.Item>
    );
}

// TODO: replace the placeholder measurements with the product's size chart from the API
function SizeChart({ sizes }: { sizes: string[] }) {
    return (
        <Sheet>
            <SheetTrigger className="font-mono text-[11px] tracking-[0.15em] text-neutral-600 uppercase underline underline-offset-4 hover:text-brand">
                Size guide
            </SheetTrigger>
            <SheetContent side="right" className="w-full sm:max-w-md">
                <SheetHeader className="px-6 pt-6">
                    <SheetTitle className="font-display text-2xl font-black tracking-tight uppercase font-stretch-75%">
                        Size chart
                    </SheetTitle>
                </SheetHeader>
                <div className="px-6">
                    <p className="mb-4 text-xs text-neutral-500">Measurements in inches, taken flat across the garment.</p>
                    <table className="w-full border-collapse font-mono text-xs">
                        <thead>
                            <tr className="border-b border-neutral-950 text-left">
                                <th className="py-2">Size</th>
                                <th className="py-2">Chest</th>
                                <th className="py-2">Length</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sizes.map((s, i) => (
                                <tr key={s} className="border-b border-neutral-200">
                                    <td className="py-2.5 font-semibold">{s}</td>
                                    <td className="py-2.5">{36 + i * 2}</td>
                                    <td className="py-2.5">{26 + i}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </SheetContent>
        </Sheet>
    );
}
