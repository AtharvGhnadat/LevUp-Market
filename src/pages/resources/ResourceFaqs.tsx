import {
  ArrowDownToLine,
  ArrowRight,
  ChevronDown,
  Headphones,
  LockKeyhole,
  Repeat2,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { useCallback, useId, useState } from "react";
import { ResourceLink } from "@/components/layout/ResourceLink";
import {
  filterHref,
  helpTopicLabel,
  knowledgeHref,
  readHelpTopic,
  readKnowledgeFilters,
  resourceLibraryRoutes,
} from "@/resources/model";
import { navigateResource, useResourceSearch } from "@/resources/navigation";
import { loadPublishedFaqs, type PublishedFaq } from "@/resources/repository";
import { useResourceQuery } from "@/resources/use-resource-query";

const icons = {
  purchases: ShoppingCart,
  files: ArrowDownToLine,
  delivery: Truck,
  changes: Repeat2,
  technical: Headphones,
  account: LockKeyhole,
};
const link =
  "inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-volt-text underline underline-offset-4";

function FaqRow({ faq }: { faq: PublishedFaq }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const Icon = icons[faq.help_topic];
  return (
    <li className="min-w-0 rounded-md border border-line bg-white">
      <h3 className="font-sans">
        <button
          id={id + "-trigger"}
          type="button"
          aria-expanded={open}
          aria-controls={id + "-answer"}
          onClick={() => setOpen(!open)}
          className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-start text-sm font-semibold hover:bg-mineral/65"
        >
          <Icon className="size-5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1 wrap-anywhere">{faq.title}</span>
          <ChevronDown
            className={
              "size-4 shrink-0 motion-safe:transition-transform motion-safe:duration-150" +
              (open ? " rotate-180" : "")
            }
            aria-hidden="true"
          />
        </button>
      </h3>
      <div id={id + "-answer"} hidden={!open} className="border-t border-line px-3 pt-2">
        <div className="space-y-2 text-sm leading-relaxed wrap-anywhere">
          {faq.body.split(/\n\s*\n/).map((paragraph, index) => (
            <p className="whitespace-pre-line" key={index}>
              {paragraph}
            </p>
          ))}
        </div>
        <ResourceLink
          className={link}
          href={knowledgeHref(faq)}
          aria-label={`Read full answer: ${faq.title}`}
        >
          Read full answer <ArrowRight size={15} aria-hidden="true" />
        </ResourceLink>
      </div>
    </li>
  );
}

export function ResourceFaqs() {
  const params = new URLSearchParams(useResourceSearch());
  const topic = readHelpTopic(params.get("faq"));
  const load = useCallback((signal: AbortSignal) => loadPublishedFaqs(topic, signal), [topic]);
  const { state, retry } = useResourceQuery(load);
  const help = resourceLibraryRoutes.help;
  const libraryHref = filterHref(help, {
    ...readKnowledgeFilters(new URLSearchParams(), "help"),
    helpTopic: topic,
  });

  return (
    <section aria-labelledby="resource-faqs">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2
            id="resource-faqs"
            className="font-display text-[clamp(1.375rem,2.1vw,2rem)] font-extrabold leading-tight tracking-tight"
          >
            Frequently asked questions
          </h2>
          <p className="mt-1 text-sm">
            Quick answers to common questions about orders, downloads, delivery, and project
            support.
          </p>
        </div>
        <div className="w-full min-w-0 sm:w-52">
          <label htmlFor="resource-faq-category" className="text-sm font-semibold">
            FAQ category
          </label>
          <select
            id="resource-faq-category"
            className="workspace-input mt-1 bg-white"
            value={topic ?? ""}
            onChange={(event) => {
              const value = readHelpTopic(event.target.value);
              if (value) params.set("faq", value);
              else params.delete("faq");
              navigateResource("/resources" + (params.size ? "?" + params : ""));
            }}
          >
            <option value="">All categories</option>
            {Object.entries(helpTopicLabel).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="mt-3">
        {state.status === "loading" && (
          <>
            <p role="status" className="sr-only">
              Loading frequently asked questions…
            </p>
            <div aria-hidden="true" className="grid gap-2 md:grid-cols-2">
              {Array.from({ length: topic ? 2 : 6 }, (_, row) => (
                <div
                  key={row}
                  className="flex min-h-11 items-center rounded-md border border-line bg-white px-3"
                >
                  <div className="h-3 w-2/3 rounded-xs bg-mineral-deep" />
                </div>
              ))}
            </div>
          </>
        )}
        {state.status === "error" && (
          <div role="alert" className="rounded-md border border-line bg-white px-3 pt-2 text-sm">
            <p>Frequently asked questions are temporarily unavailable.</p>
            <button type="button" className={link} onClick={retry}>
              Try again
            </button>
          </div>
        )}
        {state.status === "ready" &&
          (state.value.length ? (
            <ul role="list" className="grid items-start gap-2 md:grid-cols-2">
              {state.value.map((faq) => (
                <FaqRow key={faq.slug} faq={faq} />
              ))}
            </ul>
          ) : (
            <p
              role="status"
              className="rounded-md border border-line bg-white p-3 text-sm text-muted"
            >
              {topic
                ? "There are no published answers in this category yet. Choose another category or visit the Help Center."
                : "There are no published FAQs yet. Visit the Help Center for support."}
            </p>
          ))}
      </div>
      <ResourceLink className={link} href={libraryHref}>
        Browse Help Center <ArrowRight size={15} aria-hidden="true" />
      </ResourceLink>
    </section>
  );
}
