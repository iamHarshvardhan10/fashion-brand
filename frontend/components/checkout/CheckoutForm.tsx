"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    BanknoteIcon,
    BriefcaseIcon,
    BuildingIcon,
    CheckIcon,
    CreditCardIcon,
    HomeIcon,
    InfoIcon,
    LockIcon,
    MinusIcon,
    PlusIcon,
    RefreshCcwIcon,
    ShieldCheckIcon,
    SmartphoneIcon,
    TagIcon,
    TruckIcon,
} from "lucide-react";
import { STORE_LOGIN_PATH } from "@/lib/access";
import { FREE_SHIPPING_THRESHOLD, shippingFor } from "@/lib/checkout";
import { formatPrice } from "@/lib/home-data";
import { cn } from "@/lib/utils";
import { authEndpoints } from "@/services/api";
import { apiConnector } from "@/services/apiConnector";
import { useShopper } from "@/components/providers/ShopperProvider";

export type CheckoutItem = {
    productId: string;
    variantId: string;
    name: string;
    href: string;
    image: string | null;
    size: string;
    color: string | null;
    price: number; // rupees
    mrp: number; // rupees
    quantity: number;
    maxQuantity: number;
    returnWindowDays: number;
};

type Props = {
    items: CheckoutItem[];
    // "buy-now" lets the shopper change the quantity here; bag quantities are changed on /bag
    source: "buy-now" | "bag";
    customer: { name: string; email: string; phone: string | null };
    codAvailable: boolean; // only when every item allows it
};

const STATES = [
    "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
    "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
    "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
    "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
    "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

const PAYMENT_METHODS = [
    { value: "upi", label: "UPI", text: "Google Pay, PhonePe, Paytm & more", icon: SmartphoneIcon },
    { value: "card", label: "Credit / debit card", text: "Visa, Mastercard, RuPay, Amex", icon: CreditCardIcon },
    { value: "netbanking", label: "Net banking", text: "All major Indian banks", icon: BuildingIcon },
    { value: "cod", label: "Cash on delivery", text: "Pay in cash or UPI at your door", icon: BanknoteIcon },
] as const;
type PaymentMethod = (typeof PAYMENT_METHODS)[number]["value"];

type Address = {
    fullName: string;
    phone: string;
    pincode: string;
    line1: string;
    line2: string;
    landmark: string;
    city: string;
    state: string;
    type: "HOME" | "WORK";
};

function validate(a: Address) {
    const errors: Partial<Record<keyof Address, string>> = {};
    if (a.fullName.trim().length < 2) errors.fullName = "Enter the recipient's full name";
    if (!/^[6-9]\d{9}$/.test(a.phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, ""))) errors.phone = "Enter a valid 10-digit mobile number";
    if (!/^[1-9]\d{5}$/.test(a.pincode)) errors.pincode = "Enter a valid 6-digit pincode";
    if (a.line1.trim().length < 3) errors.line1 = "Enter your flat, house no. or building";
    if (a.line2.trim().length < 3) errors.line2 = "Enter your area or street";
    if (a.city.trim().length < 2) errors.city = "Enter your city";
    if (!a.state) errors.state = "Select your state";
    return errors;
}

export default function CheckoutForm({ items, source, customer, codAvailable }: Props) {
    const router = useRouter();
    const shopper = useShopper();
    const [quantities, setQuantities] = useState<Record<string, number>>(() =>
        Object.fromEntries(items.map((i) => [i.variantId, i.quantity])),
    );
    const qty = (i: CheckoutItem) => quantities[i.variantId] ?? i.quantity;
    const setQty = (i: CheckoutItem, n: number) => setQuantities((q) => ({ ...q, [i.variantId]: n }));
    const [address, setAddress] = useState<Address>({
        fullName: customer.name,
        phone: customer.phone ?? "",
        pincode: "",
        line1: "",
        line2: "",
        landmark: "",
        city: "",
        state: "",
        type: "HOME",
    });
    const [errors, setErrors] = useState<Partial<Record<keyof Address, string>>>({});
    const [method, setMethod] = useState<PaymentMethod>("upi");
    const [coupon, setCoupon] = useState("");
    const [couponNote, setCouponNote] = useState<string | null>(null);
    const [notice, setNotice] = useState(false);

    const count = items.reduce((n, i) => n + qty(i), 0);
    const subtotalMrp = items.reduce((sum, i) => sum + i.mrp * qty(i), 0);
    const subtotal = items.reduce((sum, i) => sum + i.price * qty(i), 0);
    const returnDays = Math.min(...items.map((i) => i.returnWindowDays));
    const shipping = shippingFor(subtotal);
    const total = subtotal + shipping;
    const toFreeShipping = FREE_SHIPPING_THRESHOLD - subtotal;
    const methods = PAYMENT_METHODS.filter((m) => m.value !== "cod" || codAvailable);

    const set = (key: keyof Address) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const value = key === "pincode" ? e.target.value.replace(/\D/g, "").slice(0, 6) : e.target.value;
        setAddress((a) => ({ ...a, [key]: value }));
        if (errors[key]) setErrors((errs) => ({ ...errs, [key]: undefined }));
        setNotice(false);
    };

    const signOut = async () => {
        await apiConnector("POST", authEndpoints.LOGOUT_API).catch(() => {});
        await shopper.refresh();
        router.replace(`${STORE_LOGIN_PATH}?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
        router.refresh();
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const found = validate(address);
        setErrors(found);
        const first = Object.keys(found)[0];
        if (first) {
            document.getElementById(`field-${first}`)?.focus();
            return;
        }
        // TODO: create the order on the backend, then open Razorpay (or confirm a COD order)
        setNotice(true);
    };

    return (
        <form onSubmit={submit} noValidate className="mx-auto grid max-w-6xl gap-6 px-4 py-8 md:px-8 md:py-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
            <div className="space-y-4">
                <h1 className="font-display text-4xl leading-none font-black tracking-tight uppercase font-stretch-75% md:text-5xl">Checkout</h1>

                {/* 01 Contact */}
                <Section step="01" title="Contact">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <span className="flex size-10 items-center justify-center rounded-full bg-neutral-950 font-mono text-sm text-cream uppercase">
                                {customer.name.charAt(0)}
                            </span>
                            <div>
                                <p className="text-sm font-semibold">{customer.name}</p>
                                <p className="text-xs text-neutral-500">{customer.email}</p>
                            </div>
                        </div>
                        <button type="button" onClick={signOut} className="font-mono text-[11px] tracking-[0.15em] text-neutral-500 uppercase underline underline-offset-4 hover:text-brand">
                            Not you? Sign out
                        </button>
                    </div>
                </Section>

                {/* 02 Address */}
                <Section step="02" title="Delivery address">
                    <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
                        <Field id="fullName" label="Full name" error={errors.fullName}>
                            <input id="field-fullName" value={address.fullName} onChange={set("fullName")} autoComplete="name" className={inputClass} aria-invalid={Boolean(errors.fullName)} />
                        </Field>
                        <Field id="phone" label="Mobile number" error={errors.phone}>
                            <div className="flex items-center">
                                <span className="mr-2 font-mono text-sm text-neutral-500">+91</span>
                                <input id="field-phone" type="tel" inputMode="tel" value={address.phone} onChange={set("phone")} autoComplete="tel-national" className={inputClass} aria-invalid={Boolean(errors.phone)} />
                            </div>
                        </Field>
                        <Field id="pincode" label="Pincode" error={errors.pincode}>
                            <input id="field-pincode" inputMode="numeric" value={address.pincode} onChange={set("pincode")} autoComplete="postal-code" className={inputClass} aria-invalid={Boolean(errors.pincode)} />
                        </Field>
                        <Field id="city" label="City" error={errors.city}>
                            <input id="field-city" value={address.city} onChange={set("city")} autoComplete="address-level2" className={inputClass} aria-invalid={Boolean(errors.city)} />
                        </Field>
                        <Field id="line1" label="Flat, house no., building" error={errors.line1} wide>
                            <input id="field-line1" value={address.line1} onChange={set("line1")} autoComplete="address-line1" className={inputClass} aria-invalid={Boolean(errors.line1)} />
                        </Field>
                        <Field id="line2" label="Area, street, sector" error={errors.line2} wide>
                            <input id="field-line2" value={address.line2} onChange={set("line2")} autoComplete="address-line2" className={inputClass} aria-invalid={Boolean(errors.line2)} />
                        </Field>
                        <Field id="landmark" label="Landmark (optional)">
                            <input id="field-landmark" value={address.landmark} onChange={set("landmark")} className={inputClass} />
                        </Field>
                        <Field id="state" label="State" error={errors.state}>
                            <select id="field-state" value={address.state} onChange={set("state")} autoComplete="address-level1" className={cn(inputClass, "cursor-pointer")} aria-invalid={Boolean(errors.state)}>
                                <option value="" disabled>
                                    Select state
                                </option>
                                {STATES.map((s) => (
                                    <option key={s} value={s}>
                                        {s}
                                    </option>
                                ))}
                            </select>
                        </Field>
                    </div>
                    <div className="mt-6 flex items-center gap-2">
                        <span className="mr-2 font-mono text-[11px] tracking-[0.15em] text-neutral-500 uppercase">Save as</span>
                        {([
                            { value: "HOME", label: "Home", icon: HomeIcon },
                            { value: "WORK", label: "Work", icon: BriefcaseIcon },
                        ] as const).map(({ value, label, icon: Icon }) => (
                            <button
                                key={value}
                                type="button"
                                aria-pressed={address.type === value}
                                onClick={() => setAddress((a) => ({ ...a, type: value }))}
                                className={cn(
                                    "flex items-center gap-1.5 rounded-full border px-4 py-1.5 font-mono text-[11px] tracking-wider uppercase transition-colors",
                                    address.type === value ? "border-neutral-950 bg-neutral-950 text-cream" : "border-neutral-300 hover:border-neutral-950",
                                )}
                            >
                                <Icon className="size-3.5" />
                                {label}
                            </button>
                        ))}
                    </div>
                </Section>

                {/* 03 Payment */}
                <Section step="03" title="Payment method">
                    <div role="radiogroup" aria-label="Payment method" className="grid gap-3 sm:grid-cols-2">
                        {methods.map(({ value, label, text, icon: Icon }) => {
                            const active = method === value;
                            return (
                                <button
                                    key={value}
                                    type="button"
                                    role="radio"
                                    aria-checked={active}
                                    onClick={() => {
                                        setMethod(value);
                                        setNotice(false);
                                    }}
                                    className={cn(
                                        "flex items-center gap-4 border p-4 text-left transition-all",
                                        active ? "border-neutral-950 bg-neutral-950/[0.03] shadow-[inset_0_0_0_1px_#0a0a0a]" : "border-neutral-200 hover:border-neutral-400",
                                    )}
                                >
                                    <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full transition-colors", active ? "bg-neutral-950 text-cream" : "bg-neutral-100 text-neutral-700")}>
                                        <Icon className="size-4.5" strokeWidth={1.75} />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block text-sm font-semibold">{label}</span>
                                        <span className="block text-xs text-neutral-500">{text}</span>
                                    </span>
                                    <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border", active ? "border-neutral-950 bg-neutral-950 text-cream" : "border-neutral-300")}>
                                        {active && <CheckIcon className="size-3" />}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                    {!codAvailable && <p className="mt-3 text-xs text-neutral-500">Cash on delivery isn&apos;t available for this item.</p>}
                </Section>
            </div>

            {/* Summary */}
            <aside className="lg:sticky lg:top-[calc(var(--header-height)+1.5rem)]">
                <div className="border border-neutral-200 bg-white">
                    <div className="flex items-center justify-between border-b px-5 py-4">
                        <p className="font-mono text-xs tracking-[0.2em] uppercase">Order summary</p>
                        {source === "bag" && (
                            <Link href="/bag" className="font-mono text-[11px] tracking-[0.15em] text-neutral-500 uppercase underline underline-offset-4 hover:text-brand">
                                Edit bag
                            </Link>
                        )}
                    </div>

                    <ul className="max-h-[22rem] divide-y overflow-y-auto border-b">
                        {items.map((item) => (
                            <li key={item.variantId} className="flex gap-4 p-5">
                                <Link href={item.href} className="block w-16 shrink-0 overflow-hidden bg-neutral-100">
                                    {item.image && (
                                        /* eslint-disable-next-line @next/next/no-img-element -- Cloudinary URL */
                                        <img src={item.image} alt={item.name} className="aspect-3/4 w-full object-cover" />
                                    )}
                                </Link>
                                <div className="min-w-0 flex-1">
                                    <Link href={item.href} className="line-clamp-2 text-sm font-semibold hover:underline">
                                        {item.name}
                                    </Link>
                                    <p className="mt-1 font-mono text-[11px] tracking-wider text-neutral-500 uppercase">
                                        Size {item.size}
                                        {item.color && ` · ${item.color}`}
                                    </p>
                                    <div className="mt-2 flex items-center justify-between">
                                        {source === "buy-now" ? (
                                            <div className="flex h-8 items-center border border-neutral-300" role="group" aria-label="Quantity">
                                                <button type="button" aria-label="Decrease quantity" disabled={qty(item) <= 1} onClick={() => setQty(item, qty(item) - 1)} className="flex h-full w-8 items-center justify-center hover:bg-neutral-100 disabled:text-neutral-300">
                                                    <MinusIcon className="size-3" />
                                                </button>
                                                <span className="w-7 text-center font-mono text-xs tabular-nums">{qty(item)}</span>
                                                <button type="button" aria-label="Increase quantity" disabled={qty(item) >= item.maxQuantity} onClick={() => setQty(item, qty(item) + 1)} className="flex h-full w-8 items-center justify-center hover:bg-neutral-100 disabled:text-neutral-300">
                                                    <PlusIcon className="size-3" />
                                                </button>
                                            </div>
                                        ) : (
                                            <span className="font-mono text-[11px] tracking-wider text-neutral-500 uppercase">Qty {qty(item)}</span>
                                        )}
                                        <p className="font-mono text-sm font-semibold">{formatPrice(item.price * qty(item))}</p>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>

                    {/* Coupon */}
                    <div className="border-b p-5">
                        <div className="flex h-10 items-center border border-dashed border-neutral-300 focus-within:border-neutral-950">
                            <TagIcon className="ml-3 size-4 shrink-0 text-neutral-400" />
                            <input
                                value={coupon}
                                onChange={(e) => {
                                    setCoupon(e.target.value.toUpperCase());
                                    setCouponNote(null);
                                }}
                                placeholder="Coupon code"
                                aria-label="Coupon code"
                                className="h-full min-w-0 flex-1 bg-transparent px-3 font-mono text-xs tracking-wider uppercase outline-none"
                            />
                            <button
                                type="button"
                                disabled={!coupon.trim()}
                                // TODO: validate against the coupons API
                                onClick={() => setCouponNote("Coupon codes aren't available yet.")}
                                className="h-full px-4 font-mono text-[11px] font-semibold tracking-[0.15em] text-brand uppercase disabled:text-neutral-300"
                            >
                                Apply
                            </button>
                        </div>
                        {couponNote && <p className="mt-2 text-xs text-neutral-500">{couponNote}</p>}
                    </div>

                    {/* Price breakdown */}
                    <dl className="space-y-3 p-5 text-sm">
                        <Row label={`Total MRP (${count} ${count === 1 ? "item" : "items"})`} value={formatPrice(subtotalMrp)} />
                        {subtotalMrp > subtotal && <Row label="Discount on MRP" value={`−${formatPrice(subtotalMrp - subtotal)}`} className="text-emerald-700" />}
                        <Row label="Shipping" value={shipping ? formatPrice(shipping) : "Free"} className={shipping ? undefined : "text-emerald-700"} />
                        {toFreeShipping > 0 && (
                            <p className="flex items-center gap-1.5 text-xs text-neutral-500">
                                <TruckIcon className="size-3.5" /> Add {formatPrice(toFreeShipping)} more for free shipping
                            </p>
                        )}
                        <div className="flex items-baseline justify-between border-t border-dashed pt-4">
                            <dt className="font-mono text-xs tracking-[0.2em] uppercase">Total</dt>
                            <dd className="font-mono text-2xl font-semibold">{formatPrice(total)}</dd>
                        </div>
                        <p className="text-right text-[11px] text-neutral-500">Inclusive of all taxes</p>
                    </dl>

                    <div className="px-5 pb-5">
                        {subtotalMrp > subtotal && (
                            <p className="mb-3 bg-emerald-50 px-3 py-2 text-center text-xs font-medium text-emerald-800">
                                You&apos;re saving {formatPrice(subtotalMrp - subtotal)} on this order
                            </p>
                        )}
                        <button
                            type="submit"
                            className="group relative flex h-14 w-full items-center justify-center gap-2 overflow-hidden bg-brand font-mono text-xs font-semibold tracking-[0.25em] text-cream uppercase transition-colors hover:bg-[#651f12]"
                        >
                            <span className="absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/15 transition-transform duration-700 group-hover:translate-x-[400%]" />
                            <LockIcon className="size-4" />
                            {method === "cod" ? "Place order" : `Pay ${formatPrice(total)}`}
                        </button>

                        {notice && (
                            <p role="status" className="mt-3 flex gap-2 border-l-2 border-brand bg-brand/5 px-3 py-2 text-xs text-neutral-700">
                                <InfoIcon className="mt-0.5 size-3.5 shrink-0 text-brand" />
                                Online payments aren&apos;t switched on yet, so no order was placed and nothing was charged.
                            </p>
                        )}
                    </div>
                </div>

                <ul className="mt-4 grid grid-cols-3 gap-2 text-center">
                    {[
                        { icon: ShieldCheckIcon, text: "100% secure payments" },
                        { icon: RefreshCcwIcon, text: returnDays > 0 ? `${returnDays}-day easy returns` : "Includes final-sale items" },
                        { icon: TruckIcon, text: "Ships in 24–48 hrs" },
                    ].map(({ icon: Icon, text }) => (
                        <li key={text} className="flex flex-col items-center gap-1.5 px-1">
                            <Icon className="size-4.5 text-neutral-600" strokeWidth={1.5} />
                            <span className="font-mono text-[9px] leading-snug tracking-wider text-neutral-500 uppercase">{text}</span>
                        </li>
                    ))}
                </ul>
            </aside>
        </form>
    );
}

const inputClass =
    "h-10 w-full border-b border-neutral-300 bg-transparent text-sm outline-none transition-colors focus:border-neutral-950 aria-invalid:border-brand";

function Section({ step, title, children }: { step: string; title: string; children: React.ReactNode }) {
    return (
        <section className="border border-neutral-200 bg-white p-5 md:p-7">
            <h2 className="mb-6 flex items-baseline gap-3">
                <span className="font-mono text-xs text-brand">{step}</span>
                <span className="font-mono text-xs tracking-[0.2em] uppercase">{title}</span>
            </h2>
            {children}
        </section>
    );
}

function Field({ id, label, error, wide, children }: { id: string; label: string; error?: string; wide?: boolean; children: React.ReactNode }) {
    return (
        <div className={cn("grid gap-1", wide && "sm:col-span-2")}>
            <label htmlFor={`field-${id}`} className="font-mono text-[11px] tracking-[0.15em] text-neutral-500 uppercase">
                {label}
            </label>
            {children}
            {error && <span className="text-xs text-brand">{error}</span>}
        </div>
    );
}

function Row({ label, value, className }: { label: string; value: string; className?: string }) {
    return (
        <div className={cn("flex justify-between", className)}>
            <dt className={cn(!className && "text-neutral-600")}>{label}</dt>
            <dd className="font-mono">{value}</dd>
        </div>
    );
}
