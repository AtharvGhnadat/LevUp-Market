/// <reference types="vite/client" />

declare const __LEVUP_CATALOG_PREVIEW__: boolean;
declare const __LEVUP_PUBLIC_HOME_URL__: string;

declare module "@cashfreepayments/cashfree-js" {
  export interface CashfreeCheckoutOptions {
    paymentSessionId: string;
    redirectTarget?: "_modal" | "_self" | "_blank";
  }

  export interface CashfreeInstance {
    checkout(options: CashfreeCheckoutOptions): Promise<unknown>;
  }

  export interface CashfreeLoadOptions {
    mode: "sandbox" | "production";
  }

  export function load(options: CashfreeLoadOptions): Promise<CashfreeInstance>;
}
