// Server-only (next/headers can't be imported into client code)
import { cookies } from "next/headers";
import { SESSION_COOKIE, type Role } from "@/lib/access";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:9000";

export type Customer = { id: string; name: string; email: string; phone: string | null; role: Role };

// GET an API path as the signed-in shopper. null = signed out, or the request failed.
export async function getAsShopper<T>(path: string): Promise<T | null> {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const res = await fetch(`${BACKEND_URL}/api${path}`, {
        headers: { cookie: `${SESSION_COOKIE}=${token}` },
        cache: "no-store",
    }).catch(() => null);
    if (!res?.ok) return null;

    const body: { data?: T } = await res.json();
    return body.data ?? null;
}

// The signed-in shopper, confirmed by the API (which verifies the token). null = signed out.
export const getCustomer = () => getAsShopper<Customer>("/auth/me");
