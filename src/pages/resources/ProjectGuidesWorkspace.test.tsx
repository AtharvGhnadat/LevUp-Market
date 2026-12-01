import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectGuidesWorkspace } from "./ProjectGuidesWorkspace";

const mockEntries = vi.hoisted(() => [
  {
    id: "g-1",
    slug: "choose-an-engineering-project",
    kind: "guide" as const,
    discipline: null,
    topic: "choosing" as const,
    title: "How to choose the right engineering project",
    summary: "Compare the skills, tools, delivery format, and support each package requires.",
    readingMinutes: 2,
  },
  {
    id: "g-2",
    slug: "digital-files-or-hardware-kit",
    kind: "guide" as const,
    discipline: null,
    topic: "buying" as const,
    title: "Digital files or hardware kit?",
    summary: "Understand instant digital downloads vs hardware kit dispatch.",
    readingMinutes: 3,
  },
]);

vi.mock("@/resources/repository", () => ({
  loadGuideCatalog: vi.fn().mockResolvedValue({
    entries: mockEntries,
    spotlight: mockEntries[0],
    topicCounts: {
      choosing: 1,
      buying: 1,
      files: 0,
      "getting-started": 0,
      troubleshooting: 0,
    },
    totalCount: 2,
    local: false,
  }),
  searchKnowledge: vi.fn().mockResolvedValue({
    entries: mockEntries,
    more: false,
    local: false,
  }),
  suggestKnowledge: vi.fn().mockResolvedValue([]),
}));

describe("ProjectGuidesWorkspace", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/resources/guides");
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders breadcrumb, topic rail with counts, spotlight card, and articles cleanly", async () => {
    render(<ProjectGuidesWorkspace />);

    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(nav).getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(within(nav).getByRole("link", { name: "Resources" })).toHaveAttribute(
      "href",
      "/resources",
    );

    expect(screen.getByRole("heading", { level: 1, name: "Project Guides" })).toBeVisible();

    const topicsNav = screen.getByRole("navigation", { name: "Browse topics" });
    await waitFor(() => {
      expect(within(topicsNav).getByRole("link", { name: /All guides/ })).toHaveTextContent("2");
    });
    expect(within(topicsNav).getByRole("link", { name: /Buying & delivery/ })).toHaveAttribute(
      "href",
      "/resources/guides?topic=buying",
    );

    const spotlight = await screen.findByRole("region", {
      name: "How to choose the right engineering project",
    });
    expect(within(spotlight).getByRole("link", { name: "Read guide" })).toHaveAttribute(
      "href",
      "/resources/guides/choose-an-engineering-project",
    );

    const pushSpy = vi.spyOn(window.history, "pushState");
    await act(async () => {
      fireEvent.click(within(topicsNav).getByRole("link", { name: /Buying & delivery/ }));
      await Promise.resolve();
    });
    expect(pushSpy).toHaveBeenCalledWith(null, "", "/resources/guides?topic=buying");
  });
});
