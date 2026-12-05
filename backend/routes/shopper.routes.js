import { Router } from 'express'
import * as controller from '../controllers/shopper.controller.js'
import { authenticate } from '../middlewares/auth.js'
import validate from '../middlewares/validate.js'
import {
    addCartItemSchema,
    addWishlistSchema,
    cartItemIdSchema,
    updateCartItemSchema,
    wishlistProductSchema,
} from '../validations/shopper.validation.js'

// Signed-in shoppers only: every route answers 401 without a session
export const cartRoutes = Router()
cartRoutes.use(authenticate)
cartRoutes.get('/', controller.getCart)
cartRoutes.get('/count', controller.getCartCount)
cartRoutes.post('/items', validate(addCartItemSchema), controller.addCartItem)
cartRoutes.patch('/items/:id', validate(updateCartItemSchema), controller.updateCartItem)
cartRoutes.delete('/items/:id', validate(cartItemIdSchema), controller.removeCartItem)

export const wishlistRoutes = Router()
wishlistRoutes.use(authenticate)
wishlistRoutes.get('/', controller.getWishlist)
wishlistRoutes.get('/ids', controller.getWishlistIds)
wishlistRoutes.post('/', validate(addWishlistSchema), controller.addToWishlist)
wishlistRoutes.delete('/:productId', validate(wishlistProductSchema), controller.removeFromWishlist)
