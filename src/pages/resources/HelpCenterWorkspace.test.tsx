import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HelpCenterWorkspace } from "./HelpCenterWorkspace";

const mockHelps = vi.hoisted(() => [
  {
    id: "h-1",
    slug: "accessing-project-files",
    kind: "help" as const,
    discipline: null,
    topic: "files" as const,
    title: "Accessing files after purchase",
    summary: "Find digital deliverables and resolve missing file access.",
    body: "Sign in with the same account you used for the order and open My Projects.\n\nProtected documentation downloads use short-lived links.",
    readingMinutes: 1,
  },
  {
    id: "h-2",
    slug: "delivery-and-tracking",
    kind: "help" as const,
    discipline: null,
    topic: "delivery" as const,
    title: "Where can I check my delivery?",
    summary: "Check your account for order status and request help with delivery.",
    body: "Open My Orders from your account and select the order.",
    readingMinutes: 1,
  },
  {
    id: "h-3",
    slug: "what-a-package-includes",
    kind: "help" as const,
    discipline: null,
    topic: "purchases" as const,
    title: "What does a project package include?",
    summary: "Find the exact files, hardware, and assistance included in a package.",
    body: "Each package describes its own deliverables on the project page before checkout.",
    readingMinutes: 1,
  },
  {
    id: "h-4",
    slug: "request-a-project-change",
    kind: "help" as const,
    discipline: null,
    topic: "changes" as const,
    title: "How do I request a project change?",
    summary: "Tell the team what changed and ask for a revised scope.",
    body: "Open support from your account and include the project reference.",
    readingMinutes: 1,
  },
  {
    id: "h-5",
    slug: "troubleshoot-a-download",
    kind: "help" as const,
    discipline: null,
    topic: "files" as const,
    title: "What should I do if a download fails?",
    summary: "Check the account used to buy the package and open a fresh link.",
    body: "Sign in with the account used for the order and refresh your project link.",
    readingMinutes: 1,
  },
  {
    id: "h-6",
    slug: "contact-technical-support",
    kind: "help" as const,
    discipline: null,
    topic: "technical" as const,
    title: "How can I contact technical support?",
    summary: "Open a technical assistance ticket and include details that help diagnose the issue.",
    body: "Open Contact Support in Resources and sign in to attach your order and logs.",
    readingMinutes: 1,
  },
  {
    id: "h-7",
    slug: "recover-account-access",
    kind: "help" as const,
    discipline: null,
    topic: "account" as const,
    title: "What if I cannot sign in to my account?",
    summary: "Use the sign-in method you originally used or request a password reset.",
    body: "Use Google if you signed up with Google, or request a password reset email.",
    readingMinutes: 1,
  },
]);

vi.mock("@/resources/repository", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/resources/repository")>();
  return {
    ...actual,
    loadHelpCatalog: vi.fn().mockResolvedValue({
      entries: mockHelps,
      topicCounts: {
        purchases: 1,
        files: 2,
        delivery: 1,
        changes: 1,
        technical: 1,
        account: 1,
      },
      totalCount: 7,
      local: false,
    }),
    searchKnowledge: vi.fn().mockResolvedValue({
      entries: mockHelps,
      more: false,
      local: false,
    }),
    suggestKnowledge: vi.fn().mockResolvedValue([]),
  };
});

describe("HelpCenterWorkspace", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/resources/help");
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders breadcrumb, triage cards, expandable FAQs, order support desk, and helpful resources", async () => {
    render(<HelpCenterWorkspace />);

    const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(breadcrumb).getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(within(breadcrumb).getByRole("link", { name: "Resources" })).toHaveAttribute(
      "href",
      "/resources",
    );

    expect(screen.getByRole("heading", { level: 1, name: "Help Center" })).toBeVisible();

    const categories = screen.getByRole("region", { name: "What do you need help with?" });
    expect(within(categories).getByRole("link", { name: /Orders & payments/ })).toHaveAttribute(
      "href",
      "/resources/help?topic=purchases",
    );
    await waitFor(() => {
      expect(within(categories).getByRole("link", { name: /Downloads & files/ })).toHaveTextContent(
        "2 articles",
      );
    });

    const results = screen.getByRole("region", { name: "Resource results" });
    const firstFaq = within(results).getByRole("button", {
      name: /Accessing files after purchase/,
    });
    expect(firstFaq).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(firstFaq);
    expect(firstFaq).toHaveAttribute("aria-expanded", "true");
    expect(
      within(results).getByRole("link", {
        name: "Read full article: Accessing files after purchase",
      }),
    ).toHaveAttribute("href", "/resources/help/articles/accessing-project-files");

    // Initially caps overview to 6 items and expands all on click
    expect(
      within(results).queryByRole("button", { name: /What if I cannot sign in to my account\?/ }),
    ).not.toBeInTheDocument();

    fireEvent.click(within(results).getByRole("button", { name: /Browse all FAQs \(7\)/ }));
    expect(
      within(results).getByRole("button", { name: /What if I cannot sign in to my account\?/ }),
    ).toBeVisible();

    const orderSupport = screen.getByRole("complementary", { name: "Need help with an order?" });
    expect(within(orderSupport).getByRole("link", { name: "Contact support" })).toHaveAttribute(
      "href",
      "/resources/support",
    );
    expect(within(orderSupport).getByRole("link", { name: "Track ticket" })).toHaveAttribute(
      "href",
      "/account/support/tickets",
    );
    expect(within(orderSupport).getByText("LU-2036")).toBeVisible();

    const helpful = screen.getByRole("region", { name: "Helpful resources" });
    expect(within(helpful).getByRole("link", { name: "Project Guides" })).toHaveAttribute(
      "href",
      "/resources/guides",
    );
    expect(within(helpful).getByRole("link", { name: "Documentation" })).toHaveAttribute(
      "href",
      "/resources/docs",
    );

    const pushSpy = vi.spyOn(window.history, "pushState");
    await act(async () => {
      fireEvent.click(within(categories).getByRole("link", { name: /Downloads & files/ }));
      await Promise.resolve();
    });
    expect(pushSpy).toHaveBeenCalledWith(null, "", "/resources/help?topic=files");
  });
});
