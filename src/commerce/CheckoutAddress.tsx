import { useId } from "react";
import type { DeliveryAddress } from "../../supabase/functions/_shared/commerce-types";

export const emptyAddress: DeliveryAddress = {
  recipient: "",
  phone: "",
  line1: "",
  line2: "",
  landmark: "",
  city: "",
  region: "",
  pin: "",
  country: "IN",
};
export const checkoutInput =
  "mt-1 block min-h-11 w-full min-w-0 rounded-md border border-alloy/25 bg-white px-3 text-base text-alloy placeholder:text-muted/80";

export function CheckoutAddress({
  value,
  onChange,
  billing = false,
}: {
  value: DeliveryAddress;
  onChange: (address: DeliveryAddress) => void;
  billing?: boolean;
}) {
  const section = billing ? "billing" : "shipping";
  const id = useId();
  const fields = [
    {
      key: "recipient",
      label: billing ? "Billing name" : "Recipient name",
      auto: "name",
      required: true,
      max: 80,
    },
    {
      key: "phone",
      label: "Mobile number",
      auto: "tel-national",
      required: true,
      max: 10,
      pattern: "[6-9][0-9]{9}",
    },
    {
      key: "line1",
      label: "Address line 1",
      auto: "address-line1",
      required: true,
      min: 4,
      max: 160,
      wide: true,
    },
    {
      key: "line2",
      label: "Address line 2 (optional)",
      auto: "address-line2",
      max: 160,
      wide: true,
    },
    { key: "landmark", label: "Landmark (optional)", auto: "", max: 120, wide: true },
    { key: "city", label: "City", auto: "address-level2", required: true, max: 80 },
    {
      key: "region",
      label: "State or union territory",
      auto: "address-level1",
      required: true,
      max: 80,
    },
    {
      key: "pin",
      label: "Postal PIN",
      auto: "postal-code",
      required: true,
      max: 6,
      pattern: "[1-9][0-9]{5}",
    },
  ] as const;
  return (
    <div className="grid min-w-0 gap-3 sm:grid-cols-2">
      {fields.map((field) => (
        <label
          key={field.key}
          htmlFor={id + field.key}
          className={"min-w-0 text-sm font-semibold" + ("wide" in field ? " sm:col-span-2" : "")}
        >
          {field.label}
          <input
            id={id + field.key}
            className={checkoutInput}
            value={value[field.key]}
            onChange={(event) => onChange({ ...value, [field.key]: event.target.value })}
            required={"required" in field && field.required}
            minLength={"min" in field ? field.min : undefined}
            maxLength={field.max}
            autoComplete={field.auto ? section + " " + field.auto : "off"}
            inputMode={"pattern" in field ? "numeric" : undefined}
            pattern={"pattern" in field ? field.pattern : undefined}
          />
        </label>
      ))}
      <label className="min-w-0 text-sm font-semibold">
        Country
        <input
          className={checkoutInput + " bg-mineral"}
          value="India"
          readOnly
          autoComplete={section + " country-name"}
        />
      </label>
    </div>
  );
}
