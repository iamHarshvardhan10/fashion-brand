"use server";

import { updateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog";
import { NAVIGATION_TAG } from "@/lib/navigation";
import { verifyStaff } from "@/lib/actions/verify-staff";

// Called by the dashboard after industries or categories change so the navbar and the
// /shop category pages update straight away
export async function refreshNavigation() {
    if (!(await verifyStaff())) return;
    updateTag(NAVIGATION_TAG);
    updateTag(CATALOG_TAG);
}
