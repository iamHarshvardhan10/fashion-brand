import { z } from 'zod'
import { id, idParams } from './common.validation.js'

const quantity = z.coerce.number({ error: 'Quantity must be a number' }).int().min(1, 'Quantity must be at least 1').max(10, 'You can add up to 10 at a time')

export const addCartItemSchema = { body: z.object({ variantId: id, quantity: quantity.default(1) }) }
export const updateCartItemSchema = { params: idParams, body: z.object({ quantity }) }
export const cartItemIdSchema = { params: idParams }

export const addWishlistSchema = { body: z.object({ productId: id }) }
export const wishlistProductSchema = { params: z.object({ productId: id }) }
