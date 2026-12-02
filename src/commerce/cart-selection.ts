import type { CartItem } from "@/state/cart";
import {
  isDeliveryMethod,
  uuidPattern,
  type Selection,
} from "../../supabase/functions/_shared/commerce-types";

export function cartSelection(item: CartItem): Selection | null {
  const { packageId, deliveryMethod } = item.configuration ?? {};
  return packageId && uuidPattern.test(packageId) && isDeliveryMethod(deliveryMethod)
    ? { projectSlug: item.slug, packageId, deliveryMethod }
    : null;
}

export function cartSelections(items: CartItem[]): Selection[] | null {
  const selections = items.map(cartSelection);
  return selections.every((item): item is Selection => item !== null) ? selections : null;
}

export function checkoutReturnPath(orderId: string) {
  return "/checkout/return?" + new URLSearchParams({ order: orderId });
}

export function checkoutOrderPath(orderId: string) {
  return "/dashboard/orders?" + new URLSearchParams({ order: orderId });
}
