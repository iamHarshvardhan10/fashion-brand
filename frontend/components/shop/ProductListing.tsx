import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import { SHOP_PATH, SORTS, type ProductPage, type ShopSort } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import ShopProductCard from "@/components/shop/ShopProductCard";

type Props = { result: ProductPage; sort: ShopSort; basePath: string };

// ?sort=…&page=… links that keep the other parameter
function hrefFor(basePath: string, sort: ShopSort, page: number) {
    const query = new URLSearchParams();
    if (sort !== "newest") query.set("sort", sort);
    if (page > 1) query.set("page", String(page));
    const qs = query.toString();
    return qs ? `${basePath}?${qs}` : basePath;
}

export default function ProductListing({ result, sort, basePath }: Props) {
    const pages = Math.max(1, Math.ceil(result.total / result.pageSize));

    return (
        <section aria-label="Products">
            {/* Sticky toolbar under the site header */}
            <div className="sticky top-(--header-height) z-20 flex items-center justify-between gap-4 border-b bg-background/90 px-4 py-3 backdrop-blur md:px-8">
                <p className="font-mono text-[11px] tracking-[0.2em] text-neutral-500 uppercase">
                    {result.total} {result.total === 1 ? "style" : "styles"}
                </p>
                <nav aria-label="Sort" className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none]">
                    <span className="mr-2 hidden font-mono text-[11px] tracking-[0.2em] text-neutral-500 uppercase sm:inline">Sort</span>
                    {SORTS.map((option) => (
                        <Link
                            key={option.value}
                            href={hrefFor(basePath, option.value, 1)}
                            scroll={false}
                            aria-current={option.value === sort ? "true" : undefined}
                            className={cn(
                                "shrink-0 rounded-full px-3 py-1.5 font-mono text-[11px] tracking-wider whitespace-nowrap uppercase transition-colors",
                                option.value === sort ? "bg-neutral-950 text-cream" : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950",
                            )}
                        >
                            {option.label}
                        </Link>
                    ))}
                </nav>
            </div>

            {result.items.length ? (
                <div className="px-4 py-8 md:px-8 md:py-10">
                    <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-5">
                        {result.items.map((product, i) => (
                            <li
                                key={product.id}
                                className="animate-in fill-mode-both duration-500 fade-in slide-in-from-bottom-3"
                                style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}
                            >
                                <ShopProductCard product={product} priority={i < 4} />
                            </li>
                        ))}
                    </ul>

                    {pages > 1 && (
                        <nav aria-label="Pages" className="mt-14 flex items-center justify-center gap-1 font-mono text-xs">
                            <PageLink href={hrefFor(basePath, sort, result.page - 1)} disabled={result.page <= 1} label="Previous page">
                                <ArrowLeftIcon className="size-4" />
                            </PageLink>
                            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                                <PageLink key={n} href={hrefFor(basePath, sort, n)} current={n === result.page} label={`Page ${n}`}>
                                    {String(n).padStart(2, "0")}
                                </PageLink>
                            ))}
                            <PageLink href={hrefFor(basePath, sort, result.page + 1)} disabled={result.page >= pages} label="Next page">
                                <ArrowRightIcon className="size-4" />
                            </PageLink>
                        </nav>
                    )}
                </div>
            ) : (
                <EmptyState />
            )}
        </section>
    );
}

function PageLink({
    href,
    current,
    disabled,
    label,
    children,
}: {
    href: string;
    current?: boolean;
    disabled?: boolean;
    label: string;
    children: React.ReactNode;
}) {
    const className = "flex size-10 items-center justify-center rounded-full transition-colors";
    if (disabled) return <span className={cn(className, "text-neutral-300")} aria-hidden>{children}</span>;
    return (
        <Link
            href={href}
            aria-label={label}
            aria-current={current ? "page" : undefined}
            className={cn(className, current ? "bg-neutral-950 text-cream" : "hover:bg-neutral-100")}
        >
            {children}
        </Link>
    );
}

function EmptyState() {
    return (
        <div className="flex flex-col items-center px-4 py-24 text-center">
            <p className="font-mono text-xs tracking-[0.2em] text-brand uppercase">Nothing here yet</p>
            <h2 className="mt-3 font-display text-4xl leading-none font-black tracking-tight uppercase font-stretch-75% md:text-5xl">
                Dropping soon
            </h2>
            <p className="mt-4 max-w-sm text-sm text-neutral-600">
                We&apos;re putting the finishing touches on these styles. Check back shortly, or keep browsing.
            </p>
            <Link
                href={SHOP_PATH}
                className="group mt-8 flex items-center gap-2 border border-neutral-950 px-6 py-3 font-mono text-xs tracking-[0.2em] uppercase transition-colors hover:bg-neutral-950 hover:text-cream"
            >
                All categories
                <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
        </div>
    );
}
