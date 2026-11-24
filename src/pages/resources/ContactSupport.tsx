import { ArrowRight, BookOpen, Headphones, Ticket } from "lucide-react";
import { authEntry } from "@/auth/auth-navigation";
import { useAuth } from "@/auth/auth-context";
import { to } from "@/lib/routes";
import { ticketPath } from "@/resources/model";

export function ContactSupport() {
  const { state } = useAuth();
  const signedIn = state.status === "signed-in";
  const topic = new URLSearchParams(window.location.search).get("topic");
  const destination = ticketPath + (topic === "order" ? "?topic=order" : "");
  return (
    <article className="mx-auto w-full max-w-5xl px-4 py-8 text-alloy sm:px-8 sm:py-12">
      <a className="text-sm font-semibold text-volt-text underline" href={to("/resources")}>
        Resources &amp; Support
      </a>
      <div className="mt-4 grid gap-6 md:grid-cols-[1.15fr_1fr]">
        <div className="rounded-xl bg-alloy p-5 text-white sm:p-7">
          <Headphones size={34} strokeWidth={1.6} aria-hidden="true" />
          <h1 className="mt-3 font-display text-[clamp(2rem,4vw,3rem)] font-extrabold tracking-tight">
            Contact support
          </h1>
          <p className="mt-2 max-w-md leading-relaxed">
            Ask about an order, a project file, your account, or a custom request. A ticket keeps
            the request and replies together in your workspace.
          </p>
          <a
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-md bg-white px-4 text-sm font-semibold text-alloy hover:bg-mineral"
            href={signedIn ? to(destination) : authEntry("/login", destination)}
          >
            {signedIn ? "Open a support ticket" : "Sign in to open a ticket"}{" "}
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
        <div className="grid content-start divide-y divide-line rounded-xl border border-line bg-white px-4 sm:px-5">
          <a href={to(ticketPath)} className="flex items-start gap-3 py-4 hover:underline">
            <Ticket className="shrink-0" size={20} aria-hidden="true" />
            <span>
              <strong className="block">Track an existing ticket</strong>
              <span className="mt-1 block text-sm text-muted">
                Read replies, check status, and add a file if the team needs it.
              </span>
            </span>
          </a>
          <a href={to("/resources/help")} className="flex items-start gap-3 py-4 hover:underline">
            <BookOpen className="shrink-0" size={20} aria-hidden="true" />
            <span>
              <strong className="block">Browse the Help Center</strong>
              <span className="mt-1 block text-sm text-muted">
                Find answers about delivery and access to purchased files.
              </span>
            </span>
          </a>
        </div>
      </div>
    </article>
  );
}
