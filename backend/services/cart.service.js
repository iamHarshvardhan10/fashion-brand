import prisma from '../lib/prisma.js'
import ApiError from '../utils/ApiError.js'

// Matches the storefront's quantity picker
export const MAX_PER_ITEM = 10

const ITEM_INCLUDE = {
    variant: {
        select: {
            id: true,
            size: true,
            color: true,
            stock: true,
            price: true,
            mrp: true,
            isActive: true,
            product: {
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    price: true,
                    mrp: true,
                    status: true,
                    maxPerOrder: true,
                    codAvailable: true,
                    isReturnable: true,
                    returnWindowDays: true,
                    category: { select: { slug: true, name: true } },
                    subCategory: { select: { slug: true, name: true } },
                    images: { orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true, alt: true } },
                },
            },
        },
    },
}

// How many of one variant a shopper may hold: stock, the product's per-order cap, and our own cap
const limitFor = (variant) => Math.max(0, Math.min(MAX_PER_ITEM, variant.stock, variant.product.maxPerOrder ?? MAX_PER_ITEM))
const purchasable = (variant) => variant.isActive && variant.product.status === 'ACTIVE' && variant.stock > 0

function serializeItem(item) {
    const { variant } = item
    const { product } = variant
    return {
        id: item.id,
        quantity: item.quantity,
        maxQuantity: limitFor(variant),
        available: purchasable(variant),
        unitPrice: variant.price ?? product.price, // paise
        unitMrp: variant.mrp ?? product.mrp,
        variant: { id: variant.id, size: variant.size, color: variant.color, stock: variant.stock },
        product: {
            id: product.id,
            name: product.name,
            slug: product.slug,
            category: product.category,
            subCategory: product.subCategory,
            image: product.images[0] ?? null,
            codAvailable: product.codAvailable,
            returnWindowDays: product.isReturnable ? product.returnWindowDays : 0,
        },
    }
}

function serializeCart(items) {
    const lines = items.map(serializeItem)
    const live = lines.filter((l) => l.available)
    return {
        items: lines,
        count: lines.reduce((n, l) => n + l.quantity, 0),
        // Totals only cover items that can still be bought
        subtotal: live.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0),
        mrpTotal: live.reduce((sum, l) => sum + l.unitMrp * l.quantity, 0),
    }
}

async function loadVariant(variantId) {
    const variant = await prisma.productVariant.findUnique({
        where: { id: variantId },
        select: { id: true, stock: true, isActive: true, product: { select: { status: true, maxPerOrder: true } } },
    })
    if (!variant || !variant.isActive || variant.product.status !== 'ACTIVE') {
        throw ApiError.notFound('This item is no longer available')
    }
    return variant
}

export async function getCart(userId) {
    const cart = await prisma.cart.findUnique({
        where: { userId },
        include: { items: { orderBy: { createdAt: 'desc' }, include: ITEM_INCLUDE } },
    })
    return serializeCart(cart?.items ?? [])
}

export async function getCount(userId) {
    const { _sum } = await prisma.cartItem.aggregate({ where: { cart: { userId } }, _sum: { quantity: true } })
    return { count: _sum.quantity ?? 0 }
}

// Adding a size that's already in the bag increases its quantity, up to what can be bought
export async function addItem(userId, { variantId, quantity }) {
    const variant = await loadVariant(variantId)
    const limit = limitFor(variant)
    if (limit === 0) throw ApiError.conflict('This size is sold out')

    const cart = await prisma.cart.upsert({ where: { userId }, update: {}, create: { userId }, select: { id: true } })
    const existing = await prisma.cartItem.findUnique({
        where: { cartId_variantId: { cartId: cart.id, variantId } },
        select: { quantity: true },
    })
    const current = existing?.quantity ?? 0
    if (current >= limit) {
        throw ApiError.conflict(`You already have the maximum (${limit}) of this size in your bag`)
    }
    const next = Math.min(limit, current + quantity)

    await prisma.cartItem.upsert({
        where: { cartId_variantId: { cartId: cart.id, variantId } },
        update: { quantity: next },
        create: { cartId: cart.id, variantId, quantity: next },
    })
    return { ...(await getCart(userId)), added: next - current }
}

async function ownItem(userId, itemId) {
    const item = await prisma.cartItem.findFirst({ where: { id: itemId, cart: { userId } }, include: ITEM_INCLUDE })
    if (!item) throw ApiError.notFound('This item is not in your bag')
    return item
}

export async function updateItem(userId, itemId, { quantity }) {
    const item = await ownItem(userId, itemId)
    const limit = limitFor(item.variant)
    if (quantity > limit) {
        throw ApiError.badRequest(limit ? `Only ${limit} available in this size` : 'This size is sold out')
    }
    await prisma.cartItem.update({ where: { id: itemId }, data: { quantity } })
    return getCart(userId)
}

export async function removeItem(userId, itemId) {
    await ownItem(userId, itemId)
    await prisma.cartItem.delete({ where: { id: itemId } })
    return getCart(userId)
}
