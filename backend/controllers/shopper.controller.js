import * as cartService from '../services/cart.service.js'
import * as wishlistService from '../services/wishlist.service.js'

// Bag and wishlist for the signed-in shopper (routes run `authenticate` first)

export async function getCart(req, res) {
    res.json({ success: true, data: await cartService.getCart(req.user.id) })
}

export async function getCartCount(req, res) {
    res.json({ success: true, data: await cartService.getCount(req.user.id) })
}

export async function addCartItem(req, res) {
    const cart = await cartService.addItem(req.user.id, req.body)
    res.status(201).json({ success: true, message: 'Added to bag', data: cart })
}

export async function updateCartItem(req, res) {
    const cart = await cartService.updateItem(req.user.id, req.params.id, req.body)
    res.json({ success: true, message: 'Bag updated', data: cart })
}

export async function removeCartItem(req, res) {
    const cart = await cartService.removeItem(req.user.id, req.params.id)
    res.json({ success: true, message: 'Removed from bag', data: cart })
}

export async function getWishlist(req, res) {
    res.json({ success: true, data: await wishlistService.listWishlist(req.user.id) })
}

export async function getWishlistIds(req, res) {
    res.json({ success: true, data: await wishlistService.listIds(req.user.id) })
}

export async function addToWishlist(req, res) {
    const result = await wishlistService.addProduct(req.user.id, req.body.productId)
    res.status(201).json({ success: true, message: 'Saved to wishlist', data: result })
}

export async function removeFromWishlist(req, res) {
    const result = await wishlistService.removeProduct(req.user.id, req.params.productId)
    res.json({ success: true, message: 'Removed from wishlist', data: result })
}
