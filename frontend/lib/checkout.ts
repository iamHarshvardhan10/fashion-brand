// Shared by the product page and /checkout. Rupees, not paise.
// TODO: move these to the backend once orders are created there, so the server decides the total.
export const FREE_SHIPPING_THRESHOLD = 2999;
export const SHIPPING_FEE = 99;
export const MAX_QUANTITY = 10;

export const shippingFor = (subtotal: number) => (subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE);

// How many of one size a customer can order
export const maxQuantity = (stock: number, maxPerOrder?: number | null) =>
    Math.max(0, Math.min(MAX_QUANTITY, stock, maxPerOrder ?? MAX_QUANTITY));

export const checkoutHref = (item: { productId: string; variantId: string; quantity: number }) =>
    `/checkout?${new URLSearchParams({ product: item.productId, variant: item.variantId, qty: String(item.quantity) })}`;
