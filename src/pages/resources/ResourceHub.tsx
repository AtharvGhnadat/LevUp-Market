import { useState, useMemo } from "react";
import {
  Search,
  BookOpen,
  FileCode2,
  HelpCircle,
  Headphones,
  ArrowRight,
  Sparkles,
  Layers,
  Terminal,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { to } from "@/lib/routes";
import { searchIndex, type SearchItem } from "@/data/resources-data";
import { Container } from "@/components/ui/Container";

const tracks = [
  {
    title: "Project Guides",
    subtitle: "Learn, select, and build engineering projects",
    description:
      "Domain selection guides, package comparison matrices, and step-by-step custom brief specifications.",
    href: "/resources/project-guidelines",
    icon: BookOpen,
    badge: "Architectural",
    topics: ["Domain Selection", "Tier Comparison", "Custom Briefs", "14-Day Revisions"],
  },
  {
    title: "Technical Documentation",
    subtitle: "Technical files, setup and implementation",
    description:
      "Directory tree standards, PlatformIO & Arduino flashing steps, wiring conventions, and diagnostic matrices.",
    href: "/resources/documentation",
    icon: FileCode2,
    badge: "Implementation",
    topics: ["Folder Structure", "Toolchain & IDE", "Pin Conventions", "Troubleshooting"],
  },
  {
    title: "Help Center & FAQs",
    subtitle: "Purchases, downloads, accounts, refunds",
    description:
      "Clear answers on payment security, instant file access, hardware shipping timelines, and warranty terms.",
    href: "/faq",
    icon: HelpCircle,
    badge: "Buyer Desk",
    topics: ["UPI & Cards", "Digital Files", "Courier Tracking", "Replacement Warranty"],
  },
  {
    title: "Contact Support",
    subtitle: "Get assistance from the engineering team",
    description:
      "Structured ticket management with direct engineer replies, hardware replacement claims, and design reviews.",
    href: "/dashboard/support",
    icon: Headphones,
    badge: "Direct Engineering",
    topics: ["Tracked Tickets", "Order Issues", "Defect Replacement", "Replies in Messages"],
  },
];

const featuredGuides = [
  {
    title: "Engineering Domain Selection Framework",
    desc: "How to decide between IoT, bare-metal embedded, robotics, or edge AI for your project goals.",
    category: "Project Guide",
    href: "/resources/project-guidelines#domains",
    readTime: "4 min read",
  },
  {
    title: "Firmware Toolchain & Flashing Protocol",
    desc: "Complete setup for VS Code PlatformIO, USB driver sanity checks, and serial monitor baud rates.",
    category: "Documentation",
    href: "/resources/documentation#toolchain-setup",
    readTime: "6 min read",
  },
  {
    title: "Digital Deliverables & Licensing",
    desc: "Understanding code licensing, perpetual access, and deliverable file formats.",
    category: "Help Center",
    href: "/faq#file-retention-license",
    readTime: "3 min read",
  },
  {
    title: "Diagnostic & Troubleshooting Matrix",
    desc: "Resolving COM port timeouts, ESP32 brownouts, and I2C address nack errors quickly.",
    category: "Documentation",
    href: "/resources/documentation#troubleshooting-matrix",
    readTime: "5 min read",
  },
];

export function ResourceHub() {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const filteredItems = useMemo(() => {
    const q = query.toLowerCase().trim();
    return searchIndex.filter((item) => {
      const matchesCategory = activeCategory === "all" || item.category === activeCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [query, activeCategory]);

  const isSearching = query.trim().length > 0 || activeCategory !== "all";

  return (
    <div className="py-8 sm:py-12 lg:py-16">
      <Container size="content">
        {/* Header Section */}
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-md border border-line bg-white px-2.5 py-1 text-xs font-mono font-medium text-muted">
            <span className="size-1.5 rounded-full bg-volt-action" />
            <span>CENTRAL KNOWLEDGE BASE</span>
          </div>
          <h1 className="mt-4 font-display text-hero font-semibold text-alloy">
            Resources &amp; Support Hub
          </h1>
          <p className="mt-3 text-lg leading-relaxed text-muted">
            Explore engineering project guides, technical file documentation, buyer help, and
            structured support tickets for the LevUp ecosystem.
          </p>
        </div>

        {/* Central Search Bar */}
        <div className="mt-8 rounded-xl border border-line bg-white p-2.5 shadow-panel sm:p-4">
          <div className="relative flex items-center">
            <Search
              aria-hidden="true"
              className="absolute left-3.5 size-5 text-muted"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search across guides, firmware docs, schematics, FAQs, and support..."
              aria-label="Search resources"
              className="h-12 w-full rounded-lg bg-mineral/50 pl-11 pr-24 font-sans text-sm text-alloy placeholder:text-muted/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-volt-action"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-3 rounded px-2 py-1 font-mono text-xs text-muted hover:text-alloy"
              >
                Clear
              </button>
            )}
          </div>

          {/* Quick Filter Chips */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5 pt-1 sm:gap-2">
            <span className="mr-1 text-xs font-mono font-medium text-muted">Filter:</span>
            {[
              { id: "all", label: "All Resources" },
              { id: "guides", label: "Project Guides" },
              { id: "documentation", label: "Documentation" },
              { id: "faq", label: "Help Center FAQs" },
              { id: "support", label: "Support" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCategory(tab.id)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  activeCategory === tab.id
                    ? "bg-alloy text-white shadow-xs"
                    : "bg-mineral text-alloy hover:bg-mineral-deep"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Search Results */}
        {isSearching ? (
          <section className="mt-8" aria-label="Search results">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="font-display text-lg font-semibold text-alloy">Search Results</h2>
              <span className="font-mono text-xs text-muted">
                {filteredItems.length} {filteredItems.length === 1 ? "match" : "matches"} found
              </span>
            </div>

            {filteredItems.length > 0 ? (
              <div className="mt-4 divide-y divide-line rounded-xl border border-line bg-white shadow-xs">
                {filteredItems.map((item) => (
                  <a
                    key={item.id}
                    href={to(item.href)}
                    className="group flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-mineral/40 sm:flex-row sm:items-center sm:p-5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-mineral px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                          {item.categoryLabel}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-display text-base font-semibold text-alloy group-hover:text-volt-action">
                        {item.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-sm text-muted">{item.description}</p>
                    </div>
                    <div className="flex items-center gap-1 font-display text-xs font-semibold text-volt-action shrink-0 group-hover:translate-x-0.5 transition-transform">
                      <span>View</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <div className="mt-6 rounded-xl border border-line bg-white p-8 text-center">
                <p className="font-display font-medium text-alloy">
                  No resources matched your search query.
                </p>
                <p className="mt-1 text-sm text-muted">
                  Try broader terms like "schematic", "shipping", "revisions", or "ESP32".
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setActiveCategory("all");
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-volt-action hover:underline"
                >
                  Reset all filters
                </button>
              </div>
            )}
          </section>
        ) : (
          /* Default Directory: 4 Main Tracks */
          <div className="mt-10 space-y-12">
            <section>
              <div className="flex items-end justify-between border-b border-line pb-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-alloy">
                    Resource Modules
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Explore our core documentation, implementation files, and customer assistance
                    channels.
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
                {tracks.map((track) => {
                  const Icon = track.icon;
                  return (
                    <div
                      key={track.title}
                      className="group flex flex-col justify-between rounded-xl border border-line bg-white p-6 shadow-xs transition-[border-color,box-shadow] hover:border-alloy/40 hover:shadow-card"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="flex size-10 items-center justify-center rounded-lg bg-mineral text-alloy group-hover:bg-alloy group-hover:text-white transition-colors">
                            <Icon size={20} strokeWidth={1.75} />
                          </span>
                          <span className="rounded-full border border-line px-2.5 py-0.5 font-mono text-[11px] font-medium text-muted">
                            {track.badge}
                          </span>
                        </div>

                        <h3 className="mt-4 font-display text-lg font-semibold text-alloy">
                          {track.title}
                        </h3>
                        <p className="mt-1 text-xs font-medium text-volt-text">{track.subtitle}</p>
                        <p className="mt-2 text-sm leading-relaxed text-muted">
                          {track.description}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-1.5 pt-2 border-t border-line/60">
                          {track.topics.map((t) => (
                            <span
                              key={t}
                              className="rounded bg-mineral/70 px-2 py-0.5 font-mono text-[10px] text-alloy-soft"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-6 pt-2">
                        <a
                          href={to(track.href)}
                          className="inline-flex w-full items-center justify-between rounded-lg border border-line bg-mineral/50 px-4 py-2.5 font-display text-sm font-semibold text-alloy transition-colors hover:bg-mineral hover:border-alloy/30"
                        >
                          <span>Open {track.title}</span>
                          <ArrowRight
                            size={16}
                            className="text-muted group-hover:text-alloy group-hover:translate-x-0.5 transition-all"
                            strokeWidth={1.75}
                          />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Featured Guides Section */}
            <section className="rounded-2xl border border-line bg-white p-6 sm:p-8">
              <div className="flex items-center justify-between border-b border-line pb-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-alloy">
                    Featured Technical Walkthroughs
                  </h2>
                  <p className="mt-1 text-xs text-muted">
                    Recommended starting points for engineers and hardware builders.
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {featuredGuides.map((guide) => (
                  <a
                    key={guide.title}
                    href={to(guide.href)}
                    className="group rounded-xl border border-line/80 bg-mineral/20 p-4 transition-all hover:bg-mineral/50 hover:border-alloy/30"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                        {guide.category}
                      </span>
                      <span className="font-mono text-[11px] text-muted">{guide.readTime}</span>
                    </div>
                    <h3 className="mt-2 font-display text-sm font-semibold text-alloy group-hover:text-volt-action">
                      {guide.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{guide.desc}</p>
                  </a>
                ))}
              </div>
            </section>

            {/* Direct Engineering Desk Banner */}
            <section className="rounded-2xl border border-alloy/20 bg-alloy p-6 text-white sm:p-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-xl">
                  <div className="inline-flex items-center gap-1.5 rounded bg-white/10 px-2 py-0.5 font-mono text-xs text-white">
                    <span className="size-1.5 rounded-full bg-volt" />
                    <span>ENGINEERING DESK SLA: &lt; 24 HOURS</span>
                  </div>
                  <h3 className="mt-3 font-display text-xl font-semibold text-white">
                    Need Custom Hardware Engineering or Order Assistance?
                  </h3>
                  <p className="mt-1.5 text-sm text-mineral/80 leading-relaxed">
                    Our engineering team assists with circuit schematic reviews, component sourcing
                    recommendations, firmware debugging, and replacement claims.
                  </p>
                </div>
                <div className="shrink-0 flex flex-col sm:flex-row gap-3">
                  <a
                    href={to("/dashboard/support")}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-volt-action px-5 py-2.5 font-display text-sm font-semibold text-white shadow-xs transition-colors hover:bg-volt-action-hover"
                  >
                    <Headphones size={16} strokeWidth={1.75} />
                    <span>Open Support Ticket</span>
                  </a>
                  <a
                    href={to("/faq")}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 bg-transparent px-4 py-2.5 font-display text-sm font-semibold text-white transition-colors hover:bg-white/10"
                  >
                    <span>Help Center FAQ</span>
                  </a>
                </div>
              </div>
            </section>
          </div>
        )}
      </Container>
    </div>
  );
}
