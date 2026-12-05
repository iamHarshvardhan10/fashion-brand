import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";
import { categoryHref, getShopCategories } from "@/lib/catalog";
import { sized } from "@/lib/cloudinary";

export const metadata: Metadata = {
    title: "Shop all categories",
    description: "Browse every category in the store.",
};

export default async function ShopPage() {
    const categories = await getShopCategories();

    return (
        <main className="flex-1">
            <header className="bg-cream px-4 pt-10 pb-10 md:px-8 md:pt-14">
                <p className="mb-3 font-mono text-xs tracking-[0.2em] text-brand uppercase">Find your fit</p>
                <h1 className="font-display text-5xl leading-[0.9] font-black tracking-tight uppercase font-stretch-75% md:text-8xl">
                    Shop all
                </h1>
                <p className="mt-4 max-w-md text-sm text-neutral-600 md:text-base">
                    {categories.length} categories, from everyday tees to the finishing touches.
                </p>
            </header>

            <ul className="grid grid-cols-2 gap-3 px-4 py-8 md:grid-cols-3 md:px-8 md:py-12 lg:grid-cols-4 lg:gap-5">
                {categories.map((category, i) => (
                    <li
                        key={category.slug}
                        className="animate-in fill-mode-both duration-500 fade-in slide-in-from-bottom-3"
                        style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}
                    >
                        <Link href={categoryHref(category.slug)} className="group block">
                            <div className="relative aspect-4/5 overflow-hidden bg-neutral-200">
                                {category.imageUrl && (
                                    /* eslint-disable-next-line @next/next/no-img-element -- Cloudinary or /public URL */
                                    <img
                                        src={sized(category.imageUrl, 700)}
                                        alt=""
                                        loading={i < 4 ? "eager" : "lazy"}
                                        className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                                    />
                                )}
                                <div className="absolute inset-0 bg-linear-to-t from-black/55 via-black/0 to-black/0" />
                                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
                                    <div className="min-w-0">
                                        <h2 className="font-display text-2xl leading-none font-black text-cream uppercase font-stretch-75% md:text-3xl">
                                            {category.name}
                                        </h2>
                                        {category.subCategories.length > 0 && (
                                            <p className="mt-1.5 truncate font-mono text-[10px] tracking-[0.15em] text-cream/80 uppercase">
                                                {category.subCategories.map((s) => s.name).join(" · ")}
                                            </p>
                                        )}
                                    </div>
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-cream text-neutral-950 transition-transform duration-300 group-hover:rotate-45">
                                        <ArrowUpRightIcon className="size-4" />
                                    </span>
                                </div>
                            </div>
                        </Link>
                    </li>
                ))}
            </ul>
        </main>
    );
}
