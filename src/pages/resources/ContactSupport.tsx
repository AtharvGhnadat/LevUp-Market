import { useState } from "react";
import {
  Headphones,
  Mail,
  Clock,
  MapPin,
  Send,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  FileQuestion,
  ExternalLink,
} from "lucide-react";
import { to } from "@/lib/routes";
import { useAuth } from "@/auth/auth-context";
import { authEntry } from "@/auth/auth-navigation";
import { Container } from "@/components/ui/Container";

export function ContactSupport() {
  const { state } = useAuth();
  const isSignedIn = state.status === "signed-in";

  const [formState, setFormState] = useState({
    name: "",
    email: "",
    topic: "Pre-sales consultation",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formState.email || !formState.message) return;
    setSubmitted(true);
  }

  return (
    <div className="py-8 sm:py-12 lg:py-16">
      <Container size="content">
        {/* Breadcrumb Navigation */}
        <div className="mb-4 flex items-center gap-2 text-xs font-mono text-muted">
          <a href={to("/resources")} className="hover:text-alloy transition-colors">
            Resources
          </a>
          <span>/</span>
          <span className="text-alloy font-semibold">Contact &amp; Support</span>
        </div>

        {/* Header */}
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-md border border-line bg-white px-2.5 py-1 text-xs font-mono font-medium text-muted">
            <Headphones size={14} className="text-volt-action" strokeWidth={1.75} />
            <span>DIRECT ENGINEERING SUPPORT</span>
          </div>
          <h1 className="mt-4 font-display text-hero font-semibold text-alloy">
            Contact Engineering Support
          </h1>
          <p className="mt-3 text-lg leading-relaxed text-muted">
            Connect with our engineering desk for project questions, order tracking, component
            replacements, and custom architecture reviews.
          </p>
        </div>

        {/* Support Channels Overview */}
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="rounded-xl border border-line bg-white p-5 shadow-xs">
            <span className="flex size-9 items-center justify-center rounded-lg bg-mineral text-alloy">
              <Clock size={18} strokeWidth={1.75} />
            </span>
            <h2 className="mt-3 font-display text-sm font-semibold text-alloy">
              Response Timelines
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Monday – Saturday, 9:00 AM to 7:00 PM IST. Priority order tickets receive replies
              within 4 hours; general technical inquiries within 24 hours.
            </p>
          </div>

          <div className="rounded-xl border border-line bg-white p-5 shadow-xs">
            <span className="flex size-9 items-center justify-center rounded-lg bg-mineral text-alloy">
              <Mail size={18} strokeWidth={1.75} />
            </span>
            <h2 className="mt-3 font-display text-sm font-semibold text-alloy">
              Official Desk Email
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              For administrative inquiries, institutional RFPs, and corporate orders, write to our
              official engineering desk:
            </p>
            <a
              href="mailto:support@levup.in"
              className="mt-2 inline-block font-mono text-xs font-semibold text-volt-action hover:underline"
            >
              support@levup.in
            </a>
          </div>

          <div className="rounded-xl border border-line bg-white p-5 shadow-xs">
            <span className="flex size-9 items-center justify-center rounded-lg bg-mineral text-alloy">
              <MapPin size={18} strokeWidth={1.75} />
            </span>
            <h2 className="mt-3 font-display text-sm font-semibold text-alloy">
              Hardware Testing Lab
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Hardware assembly, burn-in verification, and package dispatch originate from our
              testing facilities in Bengaluru, Karnataka, India.
            </p>
          </div>
        </div>

        {/* Two-Column Area: Tracked Ticket CTA vs Guest Message */}
        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Signed-in Tracked Ticket Submission */}
          <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-alloy/20 bg-alloy p-6 sm:p-8 text-white shadow-card">
            <div>
              <div className="inline-flex items-center gap-2 rounded bg-white/10 px-2.5 py-1 font-mono text-xs text-mineral">
                <ShieldCheck size={14} className="text-volt" strokeWidth={1.75} />
                <span>RECOMMENDED FOR ORDER ASSISTANCE</span>
              </div>
              <h2 className="mt-4 font-display text-xl font-semibold text-white sm:text-2xl">
                Open a Structured, Tracked Support Ticket
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-mineral/80">
                To guarantee guaranteed engineer assignment, order reference linkage, and permanent
                record of resolution in your account, open a support ticket from your customer
                workspace.
              </p>

              <div className="mt-6 space-y-3 font-sans text-xs text-mineral/90">
                <div className="flex items-start gap-2">
                  <CheckCircle2 size={16} className="text-volt shrink-0 mt-0.5" />
                  <span>Direct link to your order number and package tier</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 size={16} className="text-volt shrink-0 mt-0.5" />
                  <span>Permanent conversation history stored in Workspace Messages</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 size={16} className="text-volt shrink-0 mt-0.5" />
                  <span>Fast-track 7-day hardware DOA replacement authorization</span>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-white/10">
              {isSignedIn ? (
                <a
                  href={to("/dashboard/support")}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-volt-action px-6 py-3 font-display text-sm font-semibold text-white shadow-xs transition-colors hover:bg-volt-action-hover w-full sm:w-auto"
                >
                  <span>Go to Workspace Support Desk</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
              ) : (
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                  <a
                    href={authEntry("/login", "/dashboard/support")}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-volt-action px-6 py-3 font-display text-sm font-semibold text-white shadow-xs transition-colors hover:bg-volt-action-hover"
                  >
                    <span>Sign In to Open Tracked Ticket</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </a>
                  <span className="text-center font-mono text-xs text-mineral/60">
                    Takes 30 seconds
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Pre-sales & Guest Inquiry */}
          <div className="lg:col-span-5 rounded-2xl border border-line bg-white p-6 sm:p-8 shadow-xs">
            <h2 className="font-display text-lg font-semibold text-alloy">
              General / Pre-Sales Inquiry
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Don’t have an active order yet? Send a direct message to our engineering team.
            </p>

            {submitted ? (
              <div className="mt-6 rounded-xl border border-line bg-mineral/30 p-6 text-center">
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                  <CheckCircle2 size={20} strokeWidth={2} />
                </span>
                <h3 className="mt-3 font-display text-sm font-semibold text-alloy">
                  Message Transmitted
                </h3>
                <p className="mt-1 text-xs text-muted leading-relaxed">
                  Thank you! An engineer will review your inquiry and email you back at{" "}
                  <span className="font-mono text-alloy font-medium">{formState.email}</span> within
                  24 hours.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setFormState({
                      name: "",
                      email: "",
                      topic: "Pre-sales consultation",
                      message: "",
                    });
                  }}
                  className="mt-4 text-xs font-semibold text-volt-action hover:underline"
                >
                  Send another inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="guest-name" className="block text-xs font-medium text-alloy">
                    Your Name
                  </label>
                  <input
                    id="guest-name"
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    placeholder="Enter your name"
                    className="mt-1 h-10 w-full rounded-lg border border-line bg-mineral/30 px-3 text-xs text-alloy placeholder:text-muted/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-volt-action"
                  />
                </div>

                <div>
                  <label htmlFor="guest-email" className="block text-xs font-medium text-alloy">
                    Email Address
                  </label>
                  <input
                    id="guest-email"
                    type="email"
                    required
                    value={formState.email}
                    onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                    placeholder="you@example.com"
                    className="mt-1 h-10 w-full rounded-lg border border-line bg-mineral/30 px-3 text-xs text-alloy placeholder:text-muted/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-volt-action"
                  />
                </div>

                <div>
                  <label htmlFor="guest-topic" className="block text-xs font-medium text-alloy">
                    Inquiry Topic
                  </label>
                  <select
                    id="guest-topic"
                    value={formState.topic}
                    onChange={(e) => setFormState({ ...formState, topic: e.target.value })}
                    className="mt-1 h-10 w-full rounded-lg border border-line bg-mineral/30 px-3 text-xs text-alloy focus:bg-white focus:outline-none focus:ring-2 focus:ring-volt-action"
                  >
                    <option>Pre-sales consultation</option>
                    <option>Custom project capability</option>
                    <option>Academic / institutional licensing</option>
                    <option>Technical clarification</option>
                    <option>Other</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="guest-msg" className="block text-xs font-medium text-alloy">
                    Message
                  </label>
                  <textarea
                    id="guest-msg"
                    required
                    rows={4}
                    minLength={10}
                    value={formState.message}
                    onChange={(e) => setFormState({ ...formState, message: e.target.value })}
                    placeholder="Describe your technical requirements or question..."
                    className="mt-1 w-full rounded-lg border border-line bg-mineral/30 p-3 text-xs text-alloy placeholder:text-muted/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-volt-action"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-alloy px-4 py-2.5 font-display text-xs font-semibold text-white shadow-xs hover:bg-alloy-soft transition-colors"
                >
                  <Send size={13} strokeWidth={1.75} />
                  <span>Send General Inquiry</span>
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Bottom Quick Help Links */}
        <section className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-line bg-white p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-mineral text-alloy">
              <FileQuestion size={18} strokeWidth={1.75} />
            </span>
            <div>
              <h3 className="font-display text-sm font-semibold text-alloy">
                Need immediate answers about payments, orders, or files?
              </h3>
              <p className="text-xs text-muted">
                Check our Help Center FAQ or read technical documentation for quick self-service
                answers.
              </p>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <a
              href={to("/faq")}
              className="rounded-lg border border-line bg-mineral/40 px-3.5 py-1.5 font-display text-xs font-semibold text-alloy hover:bg-mineral transition-colors"
            >
              Help Center
            </a>
            <a
              href={to("/resources/documentation")}
              className="rounded-lg border border-line bg-mineral/40 px-3.5 py-1.5 font-display text-xs font-semibold text-alloy hover:bg-mineral transition-colors"
            >
              Documentation
            </a>
          </div>
        </section>
      </Container>
    </div>
  );
}
