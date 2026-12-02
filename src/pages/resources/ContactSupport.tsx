import { ArrowRight, BookOpen, Check, ChevronRight, LockKeyhole, Ticket } from "lucide-react";
import { safeAuthDestination } from "@/auth/auth-navigation";
import { useAuth } from "@/auth/auth-context";
import { ResourceLink } from "@/components/layout/ResourceLink";
import { ticketPath } from "@/resources/model";
import { useResourceSearch } from "@/resources/navigation";
import { ResourceBreadcrumb } from "./ResourceBreadcrumb";
import { SupportRequestForm } from "./SupportRequestForm";

const beforeSubmitTips = [
  "Check your order details",
  "Include a screenshot or PDF if relevant",
  "Describe what you expected to happen",
] as const;

const supportSteps = [
  {
    step: "01",
    title: "Send request",
    description: "Share the details of what you need help with.",
  },
  {
    step: "02",
    title: "We review your issue",
    description: "Our team reviews your request and routes it to the right team.",
  },
  {
    step: "03",
    title: "Follow up in your account",
    description: "Check your ticket for status updates and replies from our team.",
  },
] as const;

export function ContactSupport() {
  const { state } = useAuth();
  const search = useResourceSearch();
  const next = safeAuthDestination("/resources/support" + search);

  return (
    <article className="mx-auto w-full max-w-337 px-4 pt-5 pb-12 text-alloy sm:px-6 sm:pt-7 lg:px-8 lg:pb-16">
      <ResourceBreadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Resources", href: "/resources" },
          { label: "Contact Support" },
        ]}
      />

      <header className="mt-1">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-volt-text">
          Support request
        </p>
        <h1 className="mt-1.5 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.02em] text-alloy">
          Contact Support
        </h1>
        <p className="mt-2 max-w-2xl text-[0.9375rem] leading-relaxed text-muted">
          Tell us what you need help with. We’ll route your request to the right team.
        </p>
      </header>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="min-w-0 lg:col-span-7">
          {state.status === "loading" && (
            <section
              aria-label="Support request"
              className="min-h-60 rounded-xl border border-line bg-white p-5 sm:p-7"
            >
              <p className="text-sm text-muted" role="status">
                Checking your session…
              </p>
            </section>
          )}

          {state.status !== "signed-in" && state.status !== "loading" && (
            <section
              aria-labelledby="support-signin-title"
              className="rounded-xl border border-line bg-white p-5 sm:p-7"
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-volt-tint text-volt-text">
                  <LockKeyhole size={18} strokeWidth={1.5} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="support-signin-title"
                    className="font-display text-xl font-bold tracking-tight text-alloy"
                  >
                    Submit a support request
                  </h2>
                  <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">
                    Sign in to open a private ticket linked to your orders, project downloads, or
                    custom engineering enquiries. Your conversation and files remain organized in
                    your workspace.
                  </p>
                </div>
              </div>

              <ul className="mt-5 grid gap-2.5 border-y border-line py-4 text-sm text-alloy-soft sm:grid-cols-2">
                <li className="flex items-center gap-2">
                  <Check
                    size={15}
                    strokeWidth={2}
                    className="shrink-0 text-volt-text"
                    aria-hidden="true"
                  />
                  <span>Attach an order or purchased project</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check
                    size={15}
                    strokeWidth={2}
                    className="shrink-0 text-volt-text"
                    aria-hidden="true"
                  />
                  <span>Upload PDF, PNG, or JPEG diagnostics</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check
                    size={15}
                    strokeWidth={2}
                    className="shrink-0 text-volt-text"
                    aria-hidden="true"
                  />
                  <span>Follow replies and status privately</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check
                    size={15}
                    strokeWidth={2}
                    className="shrink-0 text-volt-text"
                    aria-hidden="true"
                  />
                  <span>Return directly to this form after sign-in</span>
                </li>
              </ul>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <ResourceLink
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-volt-action px-5 text-sm font-semibold text-white hover:bg-volt-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action motion-safe:transition-colors motion-safe:duration-150"
                  href={"/login?" + new URLSearchParams({ next })}
                >
                  <span>Sign in to open a ticket</span>
                  <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
                </ResourceLink>
                <ResourceLink
                  href="/resources/help"
                  className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-semibold text-volt-text underline-offset-4 hover:underline focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
                >
                  <span>Check Help Center first</span>
                  <BookOpen size={15} strokeWidth={1.5} aria-hidden="true" />
                </ResourceLink>
              </div>
            </section>
          )}

          {state.status === "signed-in" && (
            <SupportRequestForm
              key={state.user.id + search}
              owner={state.user.id}
              ownerEmail={state.user.email ?? undefined}
              search={search}
            />
          )}
        </div>

        <aside
          className="grid gap-6 lg:sticky lg:top-24 lg:col-span-5"
          aria-label="Support options"
        >
          <div className="rounded-xl bg-alloy p-5 text-white sm:p-6">
            <h2 className="font-display text-lg font-bold tracking-tight text-white">
              Already submitted a request?
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#c2d4cf]">
              Check your ticket status and see replies from our team.
            </p>
            <ResourceLink
              href={ticketPath}
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-white/30 bg-white/5 px-4 text-sm font-semibold text-white hover:border-white/60 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt motion-safe:transition-colors motion-safe:duration-150"
            >
              <Ticket size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>Track a ticket</span>
            </ResourceLink>
          </div>

          <section aria-labelledby="before-submit-title" className="px-1">
            <h2
              id="before-submit-title"
              className="font-display text-base font-bold tracking-tight text-alloy"
            >
              Before you submit
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-alloy-soft">
              {beforeSubmitTips.map((tip) => (
                <li key={tip} className="flex items-start gap-2.5">
                  <Check
                    size={16}
                    strokeWidth={2}
                    aria-hidden="true"
                    className="mt-0.5 shrink-0 text-volt-text"
                  />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="other-help-title">
            <h2
              id="other-help-title"
              className="px-1 font-display text-base font-bold tracking-tight text-alloy"
            >
              Other ways to find help
            </h2>
            <div className="mt-3 grid gap-2.5">
              {[
                { label: "Help Center", href: "/resources/help" },
                { label: "Documentation", href: "/resources/docs" },
                { label: "Project Guides", href: "/resources/guides" },
              ].map((item) => (
                <ResourceLink
                  key={item.href}
                  href={item.href}
                  className="group flex min-h-11 items-center justify-between rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-alloy hover:border-alloy/40 hover:text-volt-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action motion-safe:transition-colors motion-safe:duration-150"
                >
                  <span>{item.label}</span>
                  <ChevronRight
                    size={17}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className="shrink-0 text-muted group-hover:translate-x-0.5 group-hover:text-volt-text motion-safe:transition-transform motion-safe:duration-150"
                  />
                </ResourceLink>
              ))}
            </div>
          </section>
        </aside>
      </div>

      <section
        aria-labelledby="how-support-works-title"
        className="mt-12 border-t border-line pt-8"
      >
        <h2
          id="how-support-works-title"
          className="font-display text-lg font-bold tracking-tight text-alloy sm:text-xl"
        >
          How support works
        </h2>
        <ol className="mt-5 grid gap-6 md:grid-cols-3 md:gap-8">
          {supportSteps.map(({ step, title, description }, index) => (
            <li key={step} className="relative flex items-start gap-3.5">
              <span
                aria-hidden="true"
                className="flex size-9 shrink-0 items-center justify-center rounded-full border border-volt/25 bg-volt-tint font-mono text-xs font-semibold tabular-nums text-volt-text"
              >
                {step}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-3">
                  <h3 className="font-display text-sm font-semibold text-alloy sm:text-base">
                    {title}
                  </h3>
                  {index < supportSteps.length - 1 && (
                    <span aria-hidden="true" className="hidden h-px flex-1 bg-line md:block" />
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}
