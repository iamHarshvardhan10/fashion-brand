import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import {
    categoryHref,
    getShopProduct,
    getShopProducts,
    parseProductId,
    productHref,
    SHOP_PATH,
    type ShopProductDetail,
} from "@/lib/catalog";
import { sized } from "@/lib/cloudinary";
import type { ProductDetail } from "@/lib/product-data";
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import SectionHeading from "@/components/home/SectionHeading";
import ProductGallery from "@/components/product/ProductGallery";
import ProductInfo from "@/components/product/ProductInfo";
import ShopProductCard from "@/components/shop/ShopProductCard";

// The URL segments of /shop/[category]/[sub]/[product] (sub is absent for products without one)
export type ProductRoute = { category: string; sub?: string; product: string };

const TAG_LABEL = { NEW: "New", BESTSELLER: "Bestseller", FEW_LEFT: "Few left" } as const;

async function load(route: ProductRoute) {
    const id = parseProductId(route.product);
    return id ? getShopProduct(id) : null;
}

export async function productMetadata(route: ProductRoute): Promise<Metadata> {
    const product = await load(route);
    if (!product) return {};
    const image = product.images[0]?.url;
    return {
        title: product.metaTitle ?? product.name,
        description: product.metaDescription ?? product.description ?? undefined,
        alternates: { canonical: productHref(product) },
        openGraph: image ? { images: [sized(image, 1200)] } : undefined,
    };
}

// API product -> the shape ProductGallery / ProductInfo render. Prices go from paise to rupees.
function toDetail(p: ShopProductDetail): ProductDetail {
    // One button per size, pointing at its best-stocked colour (there's no colour picker yet)
    const sizes = new Map<string, { variantId: string; stock: number }>();
    for (const v of p.variants) {
        const current = sizes.get(v.size);
        if (!current || v.stock > current.stock) sizes.set(v.size, { variantId: v.id, stock: v.stock });
    }

    const legal = [
        { label: "Country of Origin", value: [p.countryOfOrigin] },
        p.netQuantity && { label: "Net Quantity", value: [p.netQuantity] },
        p.manufacturerDetails && { label: "Manufactured By", value: [p.manufacturerDetails] },
        p.packerDetails && { label: "Packed By", value: [p.packerDetails] },
        p.importerDetails && { label: "Imported By", value: [p.importerDetails] },
    ].filter((row): row is { label: string; value: string[] } => Boolean(row));

    return {
        id: p.id,
        name: p.name,
        price: p.price / 100,
        mrp: p.mrp / 100,
        tag: p.tag ? TAG_LABEL[p.tag] : undefined,
        image: p.images[0]?.url ?? "",
        images: p.images.map((img) => sized(img.url, 1200)),
        categoryLabel: p.subCategory?.name ?? p.category.name,
        categoryHref: categoryHref(p.category.slug, p.subCategory?.slug),
        sizes: [...sizes].map(([label, v]) => ({ label, inStock: v.stock > 0, variantId: v.variantId, stock: v.stock })),
        checkoutId: p.id,
        returnWindowDays: p.isReturnable ? p.returnWindowDays : 0,
        codAvailable: p.codAvailable,
        maxPerOrder: p.maxPerOrder,
        details: [...p.attributes.map((a) => ({ label: a.label, value: a.values })), ...legal],
        description: p.description ?? "",
        highlights: p.highlights,
    };
}

export default async function ProductView({ route }: { route: ProductRoute }) {
    const product = await load(route);
    if (!product) notFound();

    // Renamed, re-categorised or hand-typed URLs all land on the one canonical address
    const canonical = productHref(product);
    const requested = [SHOP_PATH, route.category, route.sub, route.product].filter(Boolean).join("/");
    if (decodeURI(requested) !== canonical) permanentRedirect(canonical);

    const related = await getShopProducts({ categoryId: product.category.id, sort: "newest", page: 1 });
    const others = related.items.filter((p) => p.id !== product.id).slice(0, 4);
    const detail = toDetail(product);

    return (
        <>
            <div className="px-4 pt-4 md:px-8">
                <Breadcrumb>
                    <BreadcrumbList className="font-mono text-[11px] tracking-wider uppercase">
                        <BreadcrumbItem>
                            <BreadcrumbLink render={<Link href="/" />}>Home</BreadcrumbLink>
                        </BreadcrumbItem>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                            <BreadcrumbLink render={<Link href={categoryHref(product.category.slug)} />}>
                                {product.category.name}
                            </BreadcrumbLink>
                        </BreadcrumbItem>
                        {product.subCategory && (
                            <>
                                <BreadcrumbSeparator />
                                <BreadcrumbItem>
                                    <BreadcrumbLink render={<Link href={categoryHref(product.category.slug, product.subCategory.slug)} />}>
                                        {product.subCategory.name}
                                    </BreadcrumbLink>
                                </BreadcrumbItem>
                            </>
                        )}
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                            <BreadcrumbPage className="text-neutral-950">{product.name}</BreadcrumbPage>
                        </BreadcrumbItem>
                    </BreadcrumbList>
                </Breadcrumb>
            </div>

            <section className="grid gap-8 px-4 py-6 md:px-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-12">
                <ProductGallery images={detail.images} name={product.name} />
                <div className="lg:sticky lg:top-[calc(var(--header-height)+1.5rem)] lg:self-start">
                    <ProductInfo product={detail} />
                </div>
            </section>

            {others.length > 0 && (
                <section className="px-4 py-12 md:px-8 md:py-16">
                    <SectionHeading eyebrow="Complete the fit" title="You may also like" href={categoryHref(product.category.slug)} />
                    <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 lg:gap-x-5">
                        {others.map((p) => (
                            <ShopProductCard key={p.id} product={p} />
                        ))}
                    </div>
                </section>
            )}
        </>
    );
}
