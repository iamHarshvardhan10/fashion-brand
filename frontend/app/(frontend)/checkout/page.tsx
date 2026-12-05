import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LockIcon } from "lucide-react";
import { STORE_LOGIN_PATH } from "@/lib/access";
import { getShopProduct, productHref, SHOP_PATH } from "@/lib/catalog";
import { maxQuantity } from "@/lib/checkout";
import { sized } from "@/lib/cloudinary";
import { getAsShopper, getCustomer } from "@/lib/customer";
import type { Cart } from "@/services/operations/shopperAPI";
import CheckoutForm, { type CheckoutItem } from "@/components/checkout/CheckoutForm";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

type SearchParams = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

// /checkout?product=<id>&variant=<variantId>&qty=<n>  (from "Buy now" on the product page)
export default function CheckoutPage({ searchParams }: PageProps<"/checkout">) {
    return (
        <main className="flex-1 bg-[#faf7f0]">
            <div className="border-b bg-white px-4 py-4 md:px-8">
                <div className="mx-auto flex max-w-6xl items-center justify-between">
                    <ol className="flex items-center gap-3 font-mono text-[11px] tracking-[0.2em] uppercase">
                        <li className="text-neutral-400">Bag</li>
                        <li aria-hidden className="h-px w-6 bg-neutral-300" />
                        <li className="text-neutral-950">Checkout</li>
                        <li aria-hidden className="h-px w-6 bg-neutral-300" />
                        <li className="text-neutral-400">Payment</li>
                    </ol>
                    <p className="hidden items-center gap-2 font-mono text-[11px] tracking-[0.15em] text-emerald-700 uppercase sm:flex">
                        <LockIcon className="size-3.5" /> Secure checkout
                    </p>
                </div>
            </div>
            <Suspense fallback={<CheckoutSkeleton />}>
                {searchParams.then((sp) => (
                    <CheckoutContent searchParams={sp} />
                ))}
            </Suspense>
        </main>
    );
}

async function CheckoutContent({ searchParams }: { searchParams: SearchParams }) {
    const fromBag = one(searchParams.from) === "bag";
    const productId = one(searchParams.product);
    const variantId = one(searchParams.variant);
    const qty = Number.parseInt(one(searchParams.qty) ?? "1", 10) || 1;

    // Login required: come back to this exact checkout afterwards
    const customer = await getCustomer();
    if (!customer) {
        const query = fromBag ? { from: "bag" } : { product: productId, variant: variantId, qty: String(qty) };
        const here = `/checkout?${new URLSearchParams(Object.entries(query).filter((e): e is [string, string] => Boolean(e[1])))}`;
        redirect(`${STORE_LOGIN_PATH}?next=${encodeURIComponent(here)}`);
    }
    const shopper = { name: customer.name, email: customer.email, phone: customer.phone };

    if (fromBag) {
        const cart = await getAsShopper<Cart>("/cart");
        const lines = cart?.items.filter((l) => l.available && l.quantity <= l.maxQuantity) ?? [];
        // Anything sold out or over the stock limit has to be fixed in the bag first
        if (!lines.length || lines.length !== cart?.items.length) redirect("/bag");
        return (
            <CheckoutForm
                source="bag"
                items={lines.map((l) => ({
                    productId: l.product.id,
                    variantId: l.variant.id,
                    name: l.product.name,
                    href: productHref({ id: l.product.id, slug: l.product.slug, category: l.product.category, subCategory: l.product.subCategory }),
                    image: l.product.image ? sized(l.product.image.url, 300) : null,
                    size: l.variant.size,
                    color: l.variant.color,
                    price: l.unitPrice / 100,
                    mrp: l.unitMrp / 100,
                    quantity: l.quantity,
                    maxQuantity: l.maxQuantity,
                    returnWindowDays: l.product.returnWindowDays,
                }))}
                customer={shopper}
                codAvailable={lines.every((l) => l.product.codAvailable)}
            />
        );
    }

    const product = productId ? await getShopProduct(productId) : null;
    const variant = product?.variants.find((v) => v.id === variantId);
    const limit = variant ? maxQuantity(variant.stock, product?.maxPerOrder) : 0;

    if (!product || !variant || limit === 0) {
        return (
            <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
                <p className="font-mono text-xs tracking-[0.2em] text-brand uppercase">Nothing to check out</p>
                <h1 className="mt-3 font-display text-4xl leading-none font-black uppercase font-stretch-75%">
                    {product && variant ? "Just sold out" : "Item unavailable"}
                </h1>
                <p className="mt-4 text-sm text-neutral-600">
                    {product && variant
                        ? "This size sold out while you were shopping. Pick another size and try again."
                        : "We couldn't find this item. Head back to the shop and pick a size to buy."}
                </p>
                <Link
                    href={product ? productHref(product) : SHOP_PATH}
                    className="mt-8 border border-neutral-950 px-6 py-3 font-mono text-xs tracking-[0.2em] uppercase hover:bg-neutral-950 hover:text-cream"
                >
                    {product ? "Back to product" : "Continue shopping"}
                </Link>
            </div>
        );
    }

    const item: CheckoutItem = {
        productId: product.id,
        variantId: variant.id,
        name: product.name,
        href: productHref(product),
        image: product.images[0] ? sized(product.images[0].url, 300) : null,
        size: variant.size,
        color: variant.color,
        price: (variant.price ?? product.price) / 100,
        mrp: (variant.mrp ?? product.mrp) / 100,
        quantity: Math.min(Math.max(1, qty), limit),
        maxQuantity: limit,
        returnWindowDays: product.isReturnable ? product.returnWindowDays : 0,
    };

    return <CheckoutForm source="buy-now" items={[item]} customer={shopper} codAvailable={product.codAvailable} />;
}

function CheckoutSkeleton() {
    return (
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 md:px-8 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="space-y-4">
                <Skeleton className="h-28 rounded-none bg-white" />
                <Skeleton className="h-96 rounded-none bg-white" />
                <Skeleton className="h-56 rounded-none bg-white" />
            </div>
            <Skeleton className="h-[28rem] rounded-none bg-white" />
        </div>
    );
}
