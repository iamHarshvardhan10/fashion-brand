import Link from "next/link";
import { categoryHref, SHOP_PATH, type ShopCategory, type ShopSubCategory } from "@/lib/catalog";
import { sized } from "@/lib/cloudinary";
import { cn } from "@/lib/utils";
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

type Props = {
    category: ShopCategory;
    sub?: ShopSubCategory;
    allCategories: Pick<ShopCategory, "slug" | "name">[];
};

const pad = (n: number) => String(n).padStart(2, "0");

// One layout for every category: a black band with a category switcher, the title over an outlined
// watermark, a round photo inside a slowly turning text ring, and sub-category tabs along the bottom.
// The photo stays small and round, so it looks sharp whatever resolution was uploaded.
export default function CategoryHeader({ category, sub, allCategories }: Props) {
    const title = sub?.name ?? category.name;
    const description = sub?.description ?? category.description;
    const image = sub?.imageUrl ?? category.imageUrl;
    const count = sub ? sub.productCount : category.productCount;
    const index = allCategories.findIndex((c) => c.slug === category.slug);

    return (
        <header className="relative isolate overflow-hidden bg-neutral-950 text-cream">
            {/* Outlined watermark of the category name */}
            <p
                aria-hidden
                className="pointer-events-none absolute -bottom-[0.18em] left-0 -z-10 font-display text-[24vw] leading-none font-black whitespace-nowrap text-transparent uppercase select-none font-stretch-75% [-webkit-text-stroke:1px_rgb(255_248_231/0.07)]"
            >
                {category.name}
            </p>

            <CategorySwitcher categories={allCategories} activeSlug={category.slug} />

            <div className="grid items-center gap-10 px-4 pt-6 pb-10 md:grid-cols-[minmax(0,1fr)_auto] md:px-8 md:pt-8 md:pb-14 lg:gap-20 lg:px-12">
                <div className="min-w-0">
                    <Breadcrumb>
                        <BreadcrumbList className="font-mono text-[11px] tracking-wider text-cream/50 uppercase">
                            <BreadcrumbItem>
                                <BreadcrumbLink render={<Link href="/" />} className="hover:text-cream">Home</BreadcrumbLink>
                            </BreadcrumbItem>
                            <BreadcrumbSeparator />
                            <BreadcrumbItem>
                                <BreadcrumbLink render={<Link href={SHOP_PATH} />} className="hover:text-cream">Shop</BreadcrumbLink>
                            </BreadcrumbItem>
                            <BreadcrumbSeparator />
                            {sub ? (
                                <>
                                    <BreadcrumbItem>
                                        <BreadcrumbLink render={<Link href={categoryHref(category.slug)} />} className="hover:text-cream">
                                            {category.name}
                                        </BreadcrumbLink>
                                    </BreadcrumbItem>
                                    <BreadcrumbSeparator />
                                    <BreadcrumbItem>
                                        <BreadcrumbPage className="text-cream">{sub.name}</BreadcrumbPage>
                                    </BreadcrumbItem>
                                </>
                            ) : (
                                <BreadcrumbItem>
                                    <BreadcrumbPage className="text-cream">{category.name}</BreadcrumbPage>
                                </BreadcrumbItem>
                            )}
                        </BreadcrumbList>
                    </Breadcrumb>

                    <div className="mt-10 animate-in duration-700 fade-in slide-in-from-bottom-3 md:mt-14">
                        <p className="flex items-center gap-3 font-mono text-[11px] tracking-[0.25em] text-cream/60 uppercase">
                            <span className="size-1.5 rounded-full bg-[#c4553a]" />
                            {index >= 0 ? `No. ${pad(index + 1)}` : "Category"}
                            {sub && <span>— {category.name}</span>}
                        </p>
                        <h1 className="mt-4 font-display text-6xl leading-[0.85] font-black tracking-tight uppercase font-stretch-75% sm:text-7xl md:text-8xl lg:text-9xl">
                            {title}
                        </h1>
                        {description && (
                            <p className="mt-6 max-w-md text-sm leading-relaxed text-cream/70 md:text-base">{description}</p>
                        )}
                    </div>
                </div>

                {image && <PhotoBadge image={image} title={title} count={count} />}
            </div>

            <SubCategoryTabs category={category} activeSlug={sub?.slug} />
        </header>
    );
}

// Every category, numbered, so shoppers can hop between them without going back
function CategorySwitcher({ categories, activeSlug }: { categories: Props["allCategories"]; activeSlug: string }) {
    if (categories.length < 2) return null;
    return (
        <nav aria-label="Categories" className="border-b border-cream/10">
            <ul className="flex gap-7 overflow-x-auto px-4 [scrollbar-width:none] md:px-8 lg:px-12">
                {categories.map((c, i) => {
                    const active = c.slug === activeSlug;
                    return (
                        <li key={c.slug} className="shrink-0">
                            <Link
                                href={categoryHref(c.slug)}
                                aria-current={active ? "page" : undefined}
                                className={cn(
                                    "relative flex items-baseline gap-1.5 py-3.5 font-mono text-[11px] tracking-[0.2em] uppercase transition-colors",
                                    active ? "text-cream" : "text-cream/45 hover:text-cream",
                                )}
                            >
                                <span className="text-[9px] text-cream/35">{pad(i + 1)}</span>
                                {c.name}
                                {active && <span className="absolute inset-x-0 bottom-0 h-px bg-cream" />}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}

// Round photo inside a slowly turning text ring, with a rust "n styles" stamp
function PhotoBadge({ image, title, count }: { image: string; title: string; count: number }) {
    const ring = `${title} ✦ New season ✦ ${title} ✦ Shop the edit ✦ `;
    return (
        <div className="relative mx-auto hidden size-64 shrink-0 animate-in duration-1000 fade-in zoom-in-95 md:block lg:size-80">
            <svg viewBox="0 0 200 200" aria-hidden className="absolute inset-0 size-full animate-[spin_40s_linear_infinite] motion-reduce:animate-none">
                <defs>
                    <path id="category-ring" d="M100,100 m-88,0 a88,88 0 1,1 176,0 a88,88 0 1,1 -176,0" />
                </defs>
                <text className="fill-cream/70 font-mono text-[8.5px] uppercase" letterSpacing="2">
                    <textPath href="#category-ring" textLength="548" lengthAdjust="spacing">
                        {ring}
                    </textPath>
                </text>
            </svg>
            <div className="absolute inset-[13%] overflow-hidden rounded-full bg-neutral-800 ring-1 ring-cream/15">
                {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary or /public URL */}
                <img src={sized(image, 600)} alt="" className="size-full object-cover transition-transform duration-700 hover:scale-105" />
            </div>
            {count > 0 && (
                <div className="absolute bottom-[6%] left-[2%] flex size-20 -rotate-12 flex-col items-center justify-center rounded-full bg-brand text-cream shadow-xl lg:size-24">
                    <span className="font-display text-3xl leading-none font-black font-stretch-75% lg:text-4xl">{count}</span>
                    <span className="font-mono text-[8px] tracking-[0.2em] uppercase">{count === 1 ? "style" : "styles"}</span>
                </div>
            )}
        </div>
    );
}

// Sub-category filter: "All" plus one pill per sub-category, each with its product count
function SubCategoryTabs({ category, activeSlug }: { category: ShopCategory; activeSlug?: string }) {
    if (!category.subCategories.length) return null;

    const items = [
        { key: "all", label: `All ${category.name}`, href: categoryHref(category.slug), count: category.productCount, active: !activeSlug },
        ...category.subCategories.map((s) => ({
            key: s.id,
            label: s.name,
            href: categoryHref(category.slug, s.slug),
            count: s.productCount,
            active: s.slug === activeSlug,
        })),
    ];

    return (
        <nav aria-label={`${category.name} styles`} className="border-t border-cream/10">
            <ul className="flex gap-2 overflow-x-auto px-4 py-4 [scrollbar-width:none] md:px-8 lg:px-12">
                {items.map((item) => (
                    <li key={item.key} className="shrink-0">
                        <Link
                            href={item.href}
                            scroll={false}
                            aria-current={item.active ? "page" : undefined}
                            className={cn(
                                "flex items-center gap-2 rounded-full border px-4 py-2 font-mono text-[11px] tracking-[0.15em] whitespace-nowrap uppercase transition-colors duration-300",
                                item.active
                                    ? "border-cream bg-cream text-neutral-950"
                                    : "border-cream/20 text-cream/75 hover:border-cream/60 hover:text-cream",
                            )}
                        >
                            {item.label}
                            {item.count > 0 && (
                                <span className={cn("text-[9px]", item.active ? "text-brand" : "text-cream/40")}>{pad(item.count)}</span>
                            )}
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
