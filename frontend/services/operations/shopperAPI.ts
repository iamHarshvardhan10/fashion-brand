import type { ShopProduct } from "@/lib/catalog";
import { cartEndpoints, wishlistEndpoints } from "../api";
import { apiConnector } from "../apiConnector";

// Prices are in paise, as the API sends them
export type CartLine = {
    id: string;
    quantity: number;
    maxQuantity: number;
    available: boolean;
    unitPrice: number;
    unitMrp: number;
    variant: { id: string; size: string; color: string | null; stock: number };
    product: {
        id: string;
        name: string;
        slug: string;
        category: { slug: string; name: string };
        subCategory: { slug: string; name: string } | null;
        image: { url: string; alt: string | null } | null;
        codAvailable: boolean;
        returnWindowDays: number;
    };
};

export type Cart = { items: CartLine[]; count: number; subtotal: number; mrpTotal: number };

export const fetchCart = async () => (await apiConnector<Cart>("GET", cartEndpoints.CART_API)).data.data;
export const fetchCartCount = async () => (await apiConnector<{ count: number }>("GET", cartEndpoints.CART_COUNT_API)).data.data.count;

export const addToCart = async (variantId: string, quantity: number) =>
    (await apiConnector<Cart & { added: number }>("POST", cartEndpoints.CART_ITEMS_API, { variantId, quantity })).data.data;

export const updateCartItem = async (itemId: string, quantity: number) =>
    (await apiConnector<Cart>("PATCH", cartEndpoints.CART_ITEM_API(itemId), { quantity })).data.data;

export const removeCartItem = async (itemId: string) =>
    (await apiConnector<Cart>("DELETE", cartEndpoints.CART_ITEM_API(itemId))).data.data;

export type WishlistProduct = ShopProduct & { addedAt: string };

export const fetchWishlist = async () => (await apiConnector<WishlistProduct[]>("GET", wishlistEndpoints.WISHLIST_API)).data.data;
export const fetchWishlistIds = async () => (await apiConnector<string[]>("GET", wishlistEndpoints.WISHLIST_IDS_API)).data.data;
export const saveToWishlist = (productId: string) => apiConnector("POST", wishlistEndpoints.WISHLIST_API, { productId });
export const removeFromWishlist = (productId: string) => apiConnector("DELETE", wishlistEndpoints.WISHLIST_ITEM_API(productId));
