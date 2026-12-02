import type { ReactNode } from "react";
import { Box, Check, ChevronRight } from "lucide-react";
import { safeMediaUrl } from "@/catalog/project-detail-repository";
import { Container } from "@/components/ui/Container";
import { to } from "@/lib/routes";
import "./checkout.css";

const steps = ["Cart", "Details", "Payment", "Confirmation"] as const;
type Step = (typeof steps)[number];

export function CheckoutLayout({
  step,
  title,
  action,
  children,
}: {
  step: Step;
  title?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const active = steps.indexOf(step);
  return (
    <div className="commerce-page bg-mineral pb-10 sm:pb-16">
      <Container className="max-w-6xl">
        <nav aria-label="Checkout progress" className="border-b border-alloy/15">
          <ol className="flex min-h-12 items-center gap-1 text-xs sm:gap-3 sm:text-sm">
            {steps.map((label, index) => (
              <li
                key={label}
                className="flex min-w-0 items-center gap-1 sm:gap-3"
                aria-current={index === active ? "step" : undefined}
              >
                {index > 0 && <ChevronRight className="size-3 shrink-0 text-muted" aria-hidden />}
                {index === 0 && active === 1 ? (
                  <a
                    href={to("/cart")}
                    data-app-navigation
                    className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-alloy hover:underline"
                  >
                    <Check className="hidden size-3 sm:block" aria-hidden /> Cart
                  </a>
                ) : (
                  <span className={index === active ? "font-bold text-volt-text" : "text-muted"}>
                    {label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        {title && (
          <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 pt-5 pb-4 sm:pt-8 sm:pb-5">
            <h1 className="text-[clamp(1.75rem,4vw,2.65rem)] leading-tight font-extrabold tracking-tight">
              {title}
            </h1>
            {action}
          </header>
        )}
        <div className="commerce-enter">{children}</div>
      </Container>
    </div>
  );
}

export function ProjectThumbnail({
  imageUrl,
  className = "",
}: {
  imageUrl?: string;
  className?: string;
}) {
  const image = safeMediaUrl(imageUrl);
  return (
    <span
      className={
        "relative grid aspect-square shrink-0 place-items-center overflow-hidden rounded-md bg-mineral-deep text-alloy-soft " +
        className
      }
    >
      <Box className="size-[42%]" aria-hidden />
      {image && (
        <img
          className="absolute inset-0 size-full object-cover"
          src={image}
          alt=""
          loading="lazy"
          onError={(event) => {
            event.currentTarget.hidden = true;
          }}
        />
      )}
    </span>
  );
}

export function ConfigurationLabel({ edition, delivery }: { edition: string; delivery?: string }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm text-muted">
      <span className="font-semibold text-alloy">{edition}</span>
      {delivery && <span>{delivery}</span>}
    </p>
  );
}
