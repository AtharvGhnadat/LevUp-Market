import { Search } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { cn } from "@/lib/cn";
import { to } from "@/lib/routes";
import {
  disciplineLabel,
  disciplines,
  filterHref,
  helpTopicLabel,
  kindLabel,
  knowledgeHref,
  readKnowledgeFilters,
  type KnowledgeFilters,
  type ResourceSummary,
} from "@/resources/model";
import { navigateResource } from "@/resources/navigation";
import { suggestKnowledge } from "@/resources/repository";
import { useResourceQuery } from "@/resources/use-resource-query";

export function ResourceSearchForm({ path, filters }: { path: string; filters: KnowledgeFilters }) {
  const hub = path === "/resources";
  const isHelp = filters.kind === "help";
  const [input, setInput] = useState(filters.term);
  const [filter, setFilter] = useState(filters.helpTopic ?? filters.discipline ?? "");
  const [open, setOpen] = useState(false);
  const [composing, setComposing] = useState(false);
  const [active, setActive] = useState(-1);
  const form = useRef<HTMLFormElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const listId = id + "-results";
  const fieldLabel = hub
    ? "Search guides, documentation, or help topics"
    : isHelp
      ? "Search help articles"
      : filters.kind === "doc"
        ? "Search documentation"
        : "Search guides";
  const term = input.trim();
  const filterName = isHelp ? "topic" : "discipline";
  const { kind } = filters;
  const pending = readKnowledgeFilters(
    new URLSearchParams({ q: term, [filterName]: filter }),
    kind ?? undefined,
  );
  const request = useCallback(
    (signal: AbortSignal) =>
      suggestKnowledge(
        {
          term,
          kind,
          discipline: pending.discipline,
          helpTopic: pending.helpTopic,
          page: 1,
        },
        signal,
      ),
    [term, kind, pending.discipline, pending.helpTopic],
  );
  const showing = open && !composing && Array.from(term).length >= 2;
  const { state } = useResourceQuery(showing ? request : null, 275);
  const entries = state.status === "ready" ? state.value : [];
  const expanded = showing && entries.length > 0;
  const selected = active >= 0 && expanded ? entries[active] : undefined;

  function close() {
    setOpen(false);
    setActive(-1);
  }

  useEffect(() => {
    if (!showing) return;
    function clickAway(event: PointerEvent) {
      if (event.target instanceof Node && !form.current?.contains(event.target)) {
        setOpen(false);
        setActive(-1);
      }
    }
    document.addEventListener("pointerdown", clickAway);
    return () => document.removeEventListener("pointerdown", clickAway);
  }, [showing]);

  useEffect(() => {
    if (selected)
      list.current?.children[active]?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [active, selected]);

  function choose(entry: ResourceSummary) {
    close();
    navigateResource(filterHref(path, pending));
    navigateResource(knowledgeHref(entry));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (composing) return;
    close();
    navigateResource(filterHref(path, pending));
    requestAnimationFrame(() =>
      document.getElementById("resource-query")?.focus({ preventScroll: true }),
    );
  }

  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (composing || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "Tab") close();
    if (event.key === "Escape" && showing) {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
    if (event.key === "Enter" && selected) {
      event.preventDefault();
      choose(selected);
    }
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && Array.from(term).length >= 2) {
      event.preventDefault();
      setOpen(true);
      if (!expanded) return;
      setActive((current) => {
        if (event.key === "ArrowUp") return current <= 0 ? entries.length - 1 : current - 1;
        return (current + 1) % entries.length;
      });
    }
  }

  return (
    <form
      ref={form}
      action={to(path)}
      role="search"
      onSubmit={submit}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close();
      }}
      className={cn(
        "relative",
        hub
          ? "mx-auto mt-5 flex max-w-3xl flex-wrap items-center gap-1 rounded-lg border border-line bg-white p-1.5"
          : "my-5 flex flex-wrap items-end gap-3 rounded-lg border border-line bg-mineral-deep p-3 sm:p-4",
      )}
    >
      {hub && <Search size={18} aria-hidden="true" className="ms-2 shrink-0 text-alloy" />}
      <div className={hub ? "min-w-24 flex-1" : "min-w-36 flex-1 basis-44"}>
        <label htmlFor="resource-query" className={hub ? "sr-only" : "text-sm font-semibold"}>
          {fieldLabel}
        </label>
        <input
          id="resource-query"
          name="q"
          type="search"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={expanded ? listId : undefined}
          aria-activedescendant={selected ? listId + "-" + active : undefined}
          value={input}
          maxLength={120}
          placeholder={hub ? fieldLabel + "…" : undefined}
          onChange={(event) => {
            setInput(event.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={() => setComposing(false)}
          onKeyDown={keyDown}
          onFocus={() => {
            if (term !== filters.term) setOpen(true);
          }}
          className={
            hub
              ? "h-10 w-full rounded-md px-2 text-base outline-offset-0"
              : "workspace-input mt-1 bg-white"
          }
        />
      </div>
      {!hub && (
        <label className="min-w-36 flex-1 text-sm font-semibold sm:max-w-48">
          {isHelp ? "Topic" : "Discipline"}
          <select
            name={filterName}
            value={filter}
            className="workspace-input mt-1 bg-white"
            onChange={(event) => {
              setFilter(event.target.value);
              setActive(-1);
            }}
          >
            <option value="">{isHelp ? "All topics" : "All disciplines"}</option>
            {isHelp
              ? Object.entries(helpTopicLabel).map(([option, label]) => (
                  <option key={option} value={option}>
                    {label}
                  </option>
                ))
              : disciplines.map((option) => (
                  <option key={option} value={option}>
                    {disciplineLabel[option]}
                  </option>
                ))}
          </select>
        </label>
      )}
      <button
        className={
          hub
            ? "min-h-10 rounded-md bg-alloy px-4 text-sm font-semibold text-white hover:bg-alloy/90 sm:px-6"
            : "inline-flex min-h-11 items-center gap-2 rounded-md bg-alloy px-4 text-sm font-semibold text-white"
        }
      >
        {!hub && <Search size={16} aria-hidden="true" />}Search
      </button>
      {showing && (
        <div className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-lg border border-line bg-white shadow-card">
          <p
            role="status"
            className={
              expanded
                ? "sr-only"
                : state.status === "error"
                  ? "px-3 py-2 text-sm font-medium text-volt-text"
                  : "px-3 py-2 text-sm text-muted"
            }
          >
            {state.status === "loading"
              ? "Searching resources…"
              : state.status === "error"
                ? state.message
                : entries.length
                  ? entries.length + (entries.length === 1 ? " suggestion." : " suggestions.")
                  : "No suggestions match this search."}
          </p>
          {expanded && (
            <ul
              id={listId}
              ref={list}
              role="listbox"
              aria-label="Resource suggestions"
              className="max-h-[min(19rem,45dvh)] divide-y divide-line overflow-y-auto overscroll-contain"
            >
              {entries.map((entry, index) => (
                <li
                  id={listId + "-" + index}
                  key={knowledgeHref(entry)}
                  role="option"
                  aria-selected={index === active}
                  className={cn(
                    "cursor-pointer px-3 py-2 text-sm wrap-anywhere hover:bg-mineral",
                    index === active && "bg-mineral-deep",
                  )}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(entry)}
                >
                  <span className="block text-xs font-medium text-muted">
                    {kindLabel[entry.kind]}
                  </span>
                  <strong className="block">
                    <Match text={entry.title} term={term} />
                  </strong>
                  <span className="line-clamp-2 text-muted">
                    <Match text={entry.summary} term={term} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}

function Match({ text, term }: { text: string; term: string }) {
  const escaped = term
    .split(/\s+/u)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (escaped.length === 0) return text;
  return text.split(new RegExp("(" + escaped.join("|") + ")", "giu")).map((part, index) =>
    index % 2 ? (
      <mark key={index} className="bg-volt-tint text-alloy">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
