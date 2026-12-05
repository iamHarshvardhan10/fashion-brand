import prisma from '../lib/prisma.js'
import ApiError from '../utils/ApiError.js'

// Same card fields the storefront product lists use
const PRODUCT_SELECT = {
    id: true,
    name: true,
    slug: true,
    price: true,
    mrp: true,
    tag: true,
    totalStock: true,
    status: true,
    category: { select: { id: true, name: true, slug: true } },
    subCategory: { select: { id: true, name: true, slug: true } },
    images: { orderBy: { sortOrder: 'asc' }, take: 2, select: { url: true, alt: true } },
}

export async function listWishlist(userId) {
    const rows = await prisma.wishlistItem.findMany({
        where: { userId, product: { status: 'ACTIVE' } }, // unpublished products drop out quietly
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true, product: { select: PRODUCT_SELECT } },
    })
    return rows.map(({ createdAt, product: { images, status, ...product } }) => ({ // eslint-disable-line no-unused-vars
        ...product,
        image: images[0] ?? null,
        hoverImage: images[1] ?? null,
        addedAt: createdAt,
    }))
}

// Just the ids, so every heart on a page can show its state
export async function listIds(userId) {
    const rows = await prisma.wishlistItem.findMany({ where: { userId }, select: { productId: true } })
    return rows.map((r) => r.productId)
}

export async function addProduct(userId, productId) {
    const product = await prisma.product.findFirst({ where: { id: productId, status: 'ACTIVE' }, select: { id: true } })
    if (!product) throw ApiError.notFound('This product is no longer available')
    // Idempotent: saving twice is fine
    await prisma.wishlistItem.upsert({
        where: { userId_productId: { userId, productId } },
        update: {},
        create: { userId, productId },
    })
    return { productId, saved: true }
}

export async function removeProduct(userId, productId) {
    await prisma.wishlistItem.deleteMany({ where: { userId, productId } })
    return { productId, saved: false }
}
