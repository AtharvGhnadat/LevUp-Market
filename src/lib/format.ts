const inrOptions = { style: "currency", currency: "INR" } as const;
const inr = new Intl.NumberFormat("en-IN", { ...inrOptions, maximumFractionDigits: 0 });
const inrWithPaise = new Intl.NumberFormat("en-IN", inrOptions);

/** Monetary values are stored as integer minor units (paise), per the PRD. */
export function formatPrice(minorUnits: number): string {
  return inr.format(minorUnits / 100);
}

export function formatExactPrice(minorUnits: number): string {
  return minorUnits % 100 === 0 ? formatPrice(minorUnits) : inrWithPaise.format(minorUnits / 100);
}
