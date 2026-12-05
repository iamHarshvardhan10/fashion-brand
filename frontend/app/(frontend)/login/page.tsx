import type { Metadata } from "next";
import { Suspense } from "react";
import StoreAuthForm from "@/components/account/StoreAuthForm";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
    return (
        <main className="grid flex-1 lg:grid-cols-2">
            {/* Editorial panel */}
            <div className="relative hidden overflow-hidden bg-neutral-950 lg:block">
                {/* eslint-disable-next-line @next/next/no-img-element -- local /public image */}
                <img src="/hero/banner-2.jpg" alt="" className="absolute inset-0 size-full object-cover opacity-60" />
                <div className="absolute inset-0 bg-linear-to-t from-neutral-950 via-neutral-950/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-12 text-cream">
                    <p className="font-mono text-xs tracking-[0.25em] text-cream/70 uppercase">Members get more</p>
                    <h2 className="mt-3 font-display text-6xl leading-[0.9] font-black uppercase font-stretch-75%">
                        Faster checkout.
                        <br />
                        Early drops.
                    </h2>
                    <p className="mt-4 max-w-sm text-sm text-cream/70">Track orders, save addresses and get first access to limited releases.</p>
                </div>
            </div>

            <div className="flex items-center justify-center px-4 py-14 md:px-8">
                <div className="w-full max-w-sm">
                    <p className="font-mono text-xs tracking-[0.25em] text-brand uppercase">Your account</p>
                    <h1 className="mt-2 mb-8 font-display text-5xl leading-none font-black tracking-tight uppercase font-stretch-75%">
                        Welcome
                    </h1>
                    <Suspense>
                        <StoreAuthForm />
                    </Suspense>
                </div>
            </div>
        </main>
    );
}
