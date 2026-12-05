"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRightIcon, EyeIcon, EyeOffIcon, Loader2Icon } from "lucide-react";
import { safeStorePath } from "@/lib/access";
import { authEndpoints } from "@/services/api";
import { apiConnector } from "@/services/apiConnector";
import { ApiError, errorMessage } from "@/utils/apiError";
import { cn } from "@/lib/utils";
import { useShopper } from "@/components/providers/ShopperProvider";

type Mode = "signin" | "register";

// Storefront sign-in / create account. Both endpoints set the httpOnly session cookie.
export default function StoreAuthForm() {
    const router = useRouter();
    const shopper = useShopper();
    const searchParams = useSearchParams();
    const next = safeStorePath(searchParams.get("next"));
    const [mode, setMode] = useState<Mode>(searchParams.get("mode") === "register" ? "register" : "signin");
    const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [submitting, setSubmitting] = useState(false);

    const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
        setForm((f) => ({ ...f, [key]: e.target.value }));
        setFieldErrors((errs) => ({ ...errs, [key]: "" }));
    };

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError(null);
        setFieldErrors({});
        setSubmitting(true);
        try {
            if (mode === "signin") {
                await apiConnector("POST", authEndpoints.LOGIN_API, { email: form.email.trim(), password: form.password, portal: "store" });
            } else {
                await apiConnector("POST", authEndpoints.REGISTER_API, {
                    name: form.name.trim(),
                    email: form.email.trim(),
                    password: form.password,
                    ...(form.phone.trim() && { phone: form.phone.trim() }),
                });
            }
            await shopper.refresh(); // bag count + wishlist for the new session
            router.replace(next);
            router.refresh();
        } catch (err) {
            if (err instanceof ApiError) setFieldErrors(err.fieldErrors());
            setError(errorMessage(err, mode === "signin" ? "Could not sign in, please try again" : "Could not create your account"));
            setSubmitting(false);
        }
    }

    const switchTo = (m: Mode) => {
        setMode(m);
        setError(null);
        setFieldErrors({});
    };

    return (
        <div>
            <div role="tablist" className="mb-8 grid grid-cols-2 border-b border-neutral-200">
                {(["signin", "register"] as const).map((m) => (
                    <button
                        key={m}
                        type="button"
                        role="tab"
                        aria-selected={mode === m}
                        onClick={() => switchTo(m)}
                        className={cn(
                            "relative pb-3 font-mono text-xs tracking-[0.2em] uppercase transition-colors",
                            mode === m ? "text-neutral-950" : "text-neutral-400 hover:text-neutral-700",
                        )}
                    >
                        {m === "signin" ? "Sign in" : "Create account"}
                        {mode === m && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-neutral-950" />}
                    </button>
                ))}
            </div>

            <form onSubmit={handleSubmit} noValidate className="grid gap-5">
                {mode === "register" && (
                    <Field label="Full name" error={fieldErrors.name}>
                        <input value={form.name} onChange={set("name")} autoComplete="name" className={inputClass} required />
                    </Field>
                )}
                <Field label="Email" error={fieldErrors.email}>
                    <input type="email" inputMode="email" value={form.email} onChange={set("email")} autoComplete="email" className={inputClass} required />
                </Field>
                {mode === "register" && (
                    <Field label="Mobile number (optional)" error={fieldErrors.phone}>
                        <input type="tel" inputMode="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" placeholder="98765 43210" className={inputClass} />
                    </Field>
                )}
                <Field
                    label="Password"
                    error={fieldErrors.password}
                    hint={mode === "register" ? "At least 8 characters, with a letter and a number" : undefined}
                >
                    <div className="relative">
                        <input
                            type={showPassword ? "text" : "password"}
                            value={form.password}
                            onChange={set("password")}
                            autoComplete={mode === "signin" ? "current-password" : "new-password"}
                            className={cn(inputClass, "pr-11")}
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((s) => !s)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            className="absolute top-1/2 right-0 flex size-10 -translate-y-1/2 items-center justify-center text-neutral-500 hover:text-neutral-950"
                        >
                            {showPassword ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
                        </button>
                    </div>
                </Field>

                {error && (
                    <p role="alert" className="border-l-2 border-brand bg-brand/5 px-3 py-2 text-sm text-brand">
                        {error}
                    </p>
                )}

                <button
                    type="submit"
                    disabled={submitting}
                    className="group mt-2 flex h-13 items-center justify-center gap-2 bg-neutral-950 font-mono text-xs tracking-[0.25em] text-cream uppercase transition-colors hover:bg-brand disabled:opacity-60"
                >
                    {submitting && <Loader2Icon className="size-4 animate-spin" />}
                    {mode === "signin" ? "Sign in" : "Create account"}
                    {!submitting && <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" />}
                </button>

                <p className="text-center text-xs text-neutral-500">
                    {mode === "signin" ? "New here? " : "Already have an account? "}
                    <button
                        type="button"
                        onClick={() => switchTo(mode === "signin" ? "register" : "signin")}
                        className="font-semibold text-neutral-950 underline underline-offset-4 hover:text-brand"
                    >
                        {mode === "signin" ? "Create an account" : "Sign in"}
                    </button>
                </p>
            </form>
        </div>
    );
}

const inputClass =
    "h-11 w-full border-b border-neutral-300 bg-transparent text-sm outline-none transition-colors placeholder:text-neutral-400 focus:border-neutral-950 aria-invalid:border-brand";

function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
    return (
        <label className="grid gap-1">
            <span className="font-mono text-[11px] tracking-[0.15em] text-neutral-500 uppercase">{label}</span>
            {children}
            {error ? <span className="text-xs text-brand">{error}</span> : hint && <span className="text-xs text-neutral-400">{hint}</span>}
        </label>
    );
}
