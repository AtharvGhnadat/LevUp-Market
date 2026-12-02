export type DeliveryMethod = "digital" | "physical_kit" | "hybrid";
export type GatewayMode = "sandbox" | "production";
export type PaymentState =
  "created" | "processing" | "pending" | "paid" | "failed" | "cancelled" | "expired" | "refunded";

export type Selection = {
  projectSlug: string;
  packageId: string;
  deliveryMethod: DeliveryMethod;
};
export type QuoteLine = Selection & {
  projectId: string;
  projectTitle: string;
  packageName: string;
  deliveryMethodLabel: string;
  deliveryEstimate: string;
  requiresShippingAddress: boolean;
  quantity: 1;
  unitPricePaise: number;
  deliveryFeePaise: number;
  taxPaise: number;
  lineTotalPaise: number;
};
export type Quote = {
  items: QuoteLine[];
  currency: "INR";
  editionPaise: number;
  hardwarePaise: number;
  shippingPaise: number;
  shippingTaxPaise: number;
  taxPaise: number;
  taxMode: "included" | "added" | "not_charged";
  taxBps: number;
  totalPaise: number;
  requiresShipping: boolean;
  serviceable: boolean;
};
export type DeliveryAddress = {
  recipient: string;
  phone: string;
  line1: string;
  line2: string;
  landmark: string;
  city: string;
  region: string;
  pin: string;
  country: "IN";
};
export type Contact = { name: string; email: string; phone: string };
export type Fulfillment = {
  status: "awaiting_dispatch" | "dispatched" | "delivered" | "cancelled";
  tracking_reference: string | null;
  dispatched_at: string | null;
};
export type OrderPayment = {
  orderId: string;
  state: PaymentState;
  mode: GatewayMode;
  quote: Quote;
  canResume: boolean;
  hasReceipt: boolean;
  paidAt?: string | null;
  hasDigitalAccess?: boolean;
  fulfillment: Fulfillment | null;
};
export type PaymentSession = {
  orderId: string;
  mode: GatewayMode;
  sessionId: string;
};

export const projectSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const uuidPattern = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
export const orderPattern = /^LP-[a-f0-9]{32}$/;
export const pinPattern = /^[1-9][0-9]{5}$/;
export const mobilePattern = /^[6-9][0-9]{9}$/;
export const deliveryMethods: readonly DeliveryMethod[] = ["digital", "physical_kit", "hybrid"];

export function isDeliveryMethod(value: unknown): value is DeliveryMethod {
  return deliveryMethods.some((method) => method === value);
}
