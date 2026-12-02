import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ResourceHub } from "./ResourceHub";

vi.mock("@/resources/repository", () => ({
  loadPopularResources: vi.fn().mockResolvedValue([]),
  popularResourceCount: 3,
  loadFeaturedGuides: vi.fn().mockResolvedValue([]),
  loadPublishedFaqs: vi.fn().mockResolvedValue([]),
  suggestKnowledge: vi.fn().mockResolvedValue([]),
  searchKnowledge: vi.fn().mockResolvedValue({ entries: [], more: false, local: false }),
}));

describe("ResourceHub Navigation Cards (Task 2)", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/resources");
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders four accessible equal-structure navigation cards linking to resource routes", async () => {
    await act(async () => {
      render(<ResourceHub />);
      await Promise.resolve();
    });

    const region = screen.getByRole("region", { name: "What can we help you with?" });
    const list = within(region).getByRole("list");
    const items = within(list).getAllByRole("listitem");
    const links = within(list).getAllByRole("link");

    expect(items).toHaveLength(4);
    expect(links).toHaveLength(4);

    const expected = [
      {
        title: "Project Guides",
        action: "Browse guides",
        href: "/resources/guides",
        description:
          "Step-by-step guides to help you choose, set up, and build engineering projects.",
      },
      {
        title: "Documentation",
        action: "View documentation",
        href: "/resources/docs",
        description:
          "Technical details, file formats, setup instructions, and implementation references.",
      },
      {
        title: "Help Center",
        action: "Get help",
        href: "/resources/help",
        description: "Find answers about orders, downloads, accounts, and projects.",
      },
      {
        title: "Contact Support",
        action: "Contact us",
        href: "/resources/support",
        description: "Get help with purchases, technical issues, or custom project enquiries.",
      },
    ];

    links.forEach((link, idx) => {
      const spec = expected[idx]!;
      expect(link.getAttribute("href")).toBe(spec.href);
      expect(link.getAttribute("aria-labelledby")).toBeTruthy();
      expect(link.getAttribute("aria-describedby")).toBeTruthy();
      expect(within(link).getByRole("heading", { level: 3 }).textContent).toBe(spec.title);
      expect(link.textContent).toContain(spec.action);
      expect(link.textContent).toContain(spec.description);
    });
  });

  it("navigates via SPA history without full-page reload when clicking a card", async () => {
    const pushSpy = vi.spyOn(window.history, "pushState");
    await act(async () => {
      render(<ResourceHub />);
      await Promise.resolve();
    });

    const region = screen.getByRole("region", { name: "What can we help you with?" });
    const docsCard = within(region).getByRole("link", {
      name: "Documentation View documentation",
    });

    await act(async () => {
      fireEvent.click(docsCard);
      await Promise.resolve();
    });
    expect(pushSpy).toHaveBeenCalledWith(null, "", "/resources/docs");
    expect(window.location.pathname).toBe("/resources/docs");
  });
});
