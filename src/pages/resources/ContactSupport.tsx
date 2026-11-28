import { ArrowRight, BookOpen, Headphones, Ticket } from "lucide-react";
import { safeAuthDestination } from "@/auth/auth-navigation";
import { useAuth } from "@/auth/auth-context";
import { ResourceLink } from "@/components/layout/ResourceLink";
import { ticketPath } from "@/resources/model";
import { useResourceSearch } from "@/resources/navigation";
import { SupportRequestForm } from "./SupportRequestForm";

export function ContactSupport() {
  const { state } = useAuth();
  const search = useResourceSearch();
  const next = safeAuthDestination("/resources/support" + search);
  return (
    <article className="mx-auto w-full max-w-5xl px-4 py-8 text-alloy sm:px-8 sm:py-12">
      <ResourceLink className="text-sm font-semibold text-volt-text underline" href={"/resources"}>
        Resources &amp; Support
      </ResourceLink>
      <div className="mt-4 grid items-start gap-6 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div className="grid min-w-0 gap-4">
          <div className="rounded-xl bg-alloy p-5 text-white sm:p-7">
            <Headphones size={34} strokeWidth={1.6} aria-hidden="true" />
            <h1 className="mt-3 font-display text-[clamp(2rem,4vw,3rem)] font-extrabold tracking-tight">
              Contact support
            </h1>
            <p className="mt-2 max-w-md leading-relaxed">
              Ask about an order, a project file, your account, or a custom request. A ticket keeps
              the request and replies together in your workspace.
            </p>
            {state.status === "loading" && (
              <p className="mt-4 text-sm" role="status">
                Checking your session…
              </p>
            )}
            {state.status !== "signed-in" && state.status !== "loading" && (
              <ResourceLink
                className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-md bg-white px-4 text-sm font-semibold text-alloy hover:bg-mineral"
                href={"/login?" + new URLSearchParams({ next })}
              >
                Sign in to open a ticket <ArrowRight size={16} aria-hidden="true" />
              </ResourceLink>
            )}
          </div>
          <div className="grid content-start divide-y divide-line rounded-xl border border-line bg-white px-4 sm:px-5">
            <ResourceLink href={ticketPath} className="flex items-start gap-3 py-4 hover:underline">
              <Ticket className="shrink-0" size={20} aria-hidden="true" />
              <span>
                <strong className="block">Track an existing ticket</strong>
                <span className="mt-1 block text-sm text-muted">
                  Read replies, check status, and add a file if the team needs it.
                </span>
              </span>
            </ResourceLink>
            <ResourceLink
              href={"/resources/help"}
              className="flex items-start gap-3 py-4 hover:underline"
            >
              <BookOpen className="shrink-0" size={20} aria-hidden="true" />
              <span>
                <strong className="block">Browse the Help Center</strong>
                <span className="mt-1 block text-sm text-muted">
                  Find answers about delivery and access to purchased files.
                </span>
              </span>
            </ResourceLink>
          </div>
        </div>
        {state.status === "signed-in" && (
          <SupportRequestForm key={state.user.id + search} owner={state.user.id} search={search} />
        )}
      </div>
    </article>
  );
}
