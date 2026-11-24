import { useState, useMemo } from "react";
import {
  HelpCircle,
  Search,
  ChevronDown,
  ArrowRight,
  Package,
  FileDown,
  CreditCard,
  ShieldAlert,
  Headphones,
  RotateCcw,
} from "lucide-react";
import { to } from "@/lib/routes";
import { faqItems, faqCategories, type FaqItem } from "@/data/resources-data";
import { Container } from "@/components/ui/Container";

const quickActions = [
  {
    icon: FileDown,
    title: "Access Digital Downloads",
    desc: "Retrieve verified source code, schematics, and BOM files for your purchased projects.",
    href: "/dashboard/projects",
    label: "My Projects",
  },
  {
    icon: Package,
    title: "Track Hardware Shipments",
    desc: "Check tracking numbers, dispatch dates, and courier partner details for hardware kits.",
    href: "/dashboard/orders",
    label: "Order History",
  },
  {
    icon: RotateCcw,
    title: "Request Revisions or Defect Swap",
    desc: "File a 14-day code revision request or 7-day hardware DOA replacement claim.",
    href: "/dashboard/support",
    label: "Submit Claim",
  },
];

export function HelpCenter() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return faqItems.filter((item) => {
      const matchCat = selectedCategory === "all" || item.category === selectedCategory;
      if (!matchCat) return false;
      if (!q) return true;
      return item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q);
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="py-8 sm:py-12 lg:py-16">
      <Container size="content">
        {/* Navigation Breadcrumb */}
        <div className="mb-4 flex items-center gap-2 text-xs font-mono text-muted">
          <a href={to("/resources")} className="hover:text-alloy transition-colors">
            Resources
          </a>
          <span>/</span>
          <span className="text-alloy font-semibold">Help Center</span>
        </div>

        {/* Header */}
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-md border border-line bg-white px-2.5 py-1 text-xs font-mono font-medium text-muted">
            <HelpCircle size={14} className="text-volt-action" strokeWidth={1.75} />
            <span>BUYER DESK &amp; KNOWLEDGE BASE</span>
          </div>
          <h1 className="mt-4 font-display text-hero font-semibold text-alloy">
            Help Center &amp; Buyer FAQs
          </h1>
          <p className="mt-3 text-lg leading-relaxed text-muted">
            Transparent answers regarding payment security, digital file access, courier dispatch
            timelines, hardware replacement warranties, and revisions.
          </p>
        </div>

        {/* Quick Action Cards */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <a
                key={action.title}
                href={to(action.href)}
                className="group flex flex-col justify-between rounded-xl border border-line bg-white p-5 shadow-xs transition-[border-color,box-shadow] hover:border-alloy/40 hover:shadow-card"
              >
                <div>
                  <span className="flex size-9 items-center justify-center rounded-lg bg-mineral text-alloy group-hover:bg-alloy group-hover:text-white transition-colors">
                    <Icon size={18} strokeWidth={1.75} />
                  </span>
                  <h2 className="mt-3 font-display text-sm font-semibold text-alloy">
                    {action.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{action.desc}</p>
                </div>
                <div className="mt-4 flex items-center gap-1 font-display text-xs font-semibold text-volt-action group-hover:translate-x-0.5 transition-transform">
                  <span>{action.label}</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </div>
              </a>
            );
          })}
        </div>

        {/* Search & Categories Bar */}
        <div className="mt-10 rounded-xl border border-line bg-white p-4 shadow-xs">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search frequently asked questions..."
              aria-label="Search FAQs"
              className="h-11 w-full rounded-lg bg-mineral/50 pl-10 pr-20 font-sans text-sm text-alloy placeholder:text-muted/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-volt-action"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded px-2 py-0.5 font-mono text-xs text-muted hover:text-alloy"
              >
                Clear
              </button>
            )}
          </div>

          {/* Category Tabs */}
          <div className="mt-3 flex flex-wrap gap-1.5 pt-2 border-t border-line/60">
            {faqCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedCategory === cat.id
                    ? "bg-alloy text-white shadow-xs"
                    : "bg-mineral text-alloy hover:bg-mineral-deep"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Questions Accordion List */}
        <div className="mt-6">
          <div className="flex items-center justify-between border-b border-line pb-2.5">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
              {faqCategories.find((c) => c.id === selectedCategory)?.label ?? "Questions"}
            </span>
            <span className="font-mono text-xs text-muted">
              {filteredFaqs.length} {filteredFaqs.length === 1 ? "question" : "questions"}
            </span>
          </div>

          {filteredFaqs.length > 0 ? (
            <div className="mt-3 divide-y divide-line rounded-xl border border-line bg-white shadow-xs">
              {filteredFaqs.map((faq) => (
                <details
                  key={faq.id}
                  id={faq.id}
                  className="group px-5 py-4 transition-colors hover:bg-mineral/20 open:bg-mineral/10"
                >
                  <summary className="flex cursor-pointer items-center justify-between gap-4 font-display text-base font-semibold text-alloy list-none focus:outline-none focus-visible:ring-2 focus-visible:ring-volt-action rounded">
                    <span>{faq.question}</span>
                    <ChevronDown
                      size={18}
                      className="text-muted shrink-0 transition-transform duration-200 group-open:rotate-180"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="mt-3 max-w-prose text-sm leading-relaxed text-muted pt-1">
                    <p>{faq.answer}</p>
                    {faq.actionHref && (
                      <div className="mt-3">
                        <a
                          href={to(faq.actionHref)}
                          className="inline-flex items-center gap-1 font-display text-xs font-semibold text-volt-action hover:underline"
                        >
                          <span>{faq.actionLabel || "Learn more"}</span>
                          <ArrowRight size={13} aria-hidden="true" />
                        </a>
                      </div>
                    )}
                  </div>
                </details>
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-line bg-white p-8 text-center">
              <p className="font-display font-medium text-alloy">
                No matching questions found for "{searchQuery}".
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("all");
                }}
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-volt-action hover:underline"
              >
                Reset filters
              </button>
            </div>
          )}
        </div>

        {/* Escalation CTA Box */}
        <section className="mt-12 rounded-2xl border border-line bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded bg-mineral px-2.5 py-1 font-mono text-xs text-alloy">
                <Headphones size={13} className="text-volt-action" strokeWidth={1.75} />
                <span>DIRECT SUPPORT ESCALATION</span>
              </div>
              <h2 className="mt-3 font-display text-lg font-semibold text-alloy">
                Have a Question That Isn’t Answered Here?
              </h2>
              <p className="mt-1.5 text-sm text-muted leading-relaxed">
                Our engineering team reviews project questions, component replacement requests, and
                order details directly. Responses are recorded in your workspace Messages.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <a
                href={to("/dashboard/support")}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-volt-action px-5 py-2.5 font-display text-sm font-semibold text-white shadow-xs transition-colors hover:bg-volt-action-hover"
              >
                <span>Contact Engineering Support</span>
                <ArrowRight size={15} aria-hidden="true" />
              </a>
              <a
                href={to("/resources/documentation")}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-mineral/50 px-4 py-2.5 font-display text-sm font-semibold text-alloy transition-colors hover:bg-mineral"
              >
                <span>Technical Docs</span>
              </a>
            </div>
          </div>
        </section>
      </Container>
    </div>
  );
}
