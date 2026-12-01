import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DocumentationWorkspace } from "./DocumentationWorkspace";

const mockDocs = vi.hoisted(() => [
  {
    id: "d-1",
    slug: "before-you-begin",
    kind: "doc" as const,
    discipline: null,
    topic: "getting-started" as const,
    title: "Before you begin",
    summary: "Key requirements, compatibility, and quick preparation steps.",
    readingMinutes: 2,
  },
  {
    id: "d-2",
    slug: "understanding-project-files",
    kind: "doc" as const,
    discipline: null,
    topic: "getting-started" as const,
    title: "Understanding project files",
    summary: "Learn what's included in your project download and how files are structured.",
    readingMinutes: 3,
  },
  {
    id: "d-3",
    slug: "esp32-hardware-setup",
    kind: "doc" as const,
    discipline: "hardware" as const,
    topic: "hardware-setup" as const,
    title: "ESP32 hardware setup",
    summary: "Pinout, wiring guidelines, and recommended components.",
    readingMinutes: 6,
  },
]);

vi.mock("@/resources/repository", () => ({
  loadDocCatalog: vi.fn().mockResolvedValue({
    entries: mockDocs,
    essentials: [mockDocs[0], mockDocs[1]],
    topicCounts: {
      "getting-started": 2,
      "hardware-setup": 1,
      "software-environment": 0,
      "hybrid-integration": 0,
      "files-formats": 0,
      troubleshooting: 0,
    },
    totalCount: 3,
    local: false,
  }),
  searchKnowledge: vi.fn().mockResolvedValue({
    entries: mockDocs,
    more: false,
    local: false,
  }),
  suggestKnowledge: vi.fn().mockResolvedValue([]),
}));

describe("DocumentationWorkspace", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/resources/docs");
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders breadcrumb, segmented discipline tabs, topic rail, essentials, and references cleanly", async () => {
    render(<DocumentationWorkspace />);

    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(nav).getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(within(nav).getByRole("link", { name: "Resources" })).toHaveAttribute(
      "href",
      "/resources",
    );

    expect(screen.getByRole("heading", { level: 1, name: "Documentation" })).toBeVisible();

    const disciplineNav = screen.getByRole("navigation", { name: "Documentation disciplines" });
    expect(within(disciplineNav).getByRole("link", { name: "All documentation" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(within(disciplineNav).getByRole("link", { name: "Hardware" })).toHaveAttribute(
      "href",
      "/resources/docs?discipline=hardware",
    );
    expect(within(disciplineNav).getByRole("link", { name: "Software" })).toHaveAttribute(
      "href",
      "/resources/docs?discipline=software",
    );
    expect(within(disciplineNav).getByRole("link", { name: "Hybrid" })).toHaveAttribute(
      "href",
      "/resources/docs?discipline=hybrid",
    );

    const topicsNav = screen.getByRole("navigation", { name: "Documentation topics" });
    await waitFor(() => {
      expect(within(topicsNav).getByRole("link", { name: /Getting started/ })).toHaveTextContent(
        "(2)",
      );
    });

    const essentials = await screen.findByRole("region", { name: "Start with the essentials" });
    expect(within(essentials).getByRole("link", { name: /Before you begin/ })).toHaveAttribute(
      "href",
      "/resources/docs/projects/before-you-begin",
    );
    expect(
      within(essentials).getByRole("link", { name: /Understanding project files/ }),
    ).toHaveAttribute("href", "/resources/docs/projects/understanding-project-files");

    const results = screen.getByRole("region", { name: "Resource results" });
    expect(within(results).getByRole("link", { name: /ESP32 hardware setup/ })).toHaveTextContent(
      "6 min read",
    );

    const pushSpy = vi.spyOn(window.history, "pushState");
    await act(async () => {
      fireEvent.click(within(topicsNav).getByRole("link", { name: /Hardware setup/ }));
      await Promise.resolve();
    });
    expect(pushSpy).toHaveBeenCalledWith(null, "", "/resources/docs?topic=hardware-setup");
  });
});
