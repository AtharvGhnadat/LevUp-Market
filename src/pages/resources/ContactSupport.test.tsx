import "@testing-library/jest-dom/vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContactSupport } from "./ContactSupport";

const mockAuthState = vi.hoisted(() => ({
  status: "signed-out" as "loading" | "signed-out" | "signed-in",
  user: undefined as { id: string; email?: string } | undefined,
}));

vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ state: mockAuthState }),
}));

vi.mock("@/workspace/repository", () => ({
  loadOrders: vi.fn().mockResolvedValue([]),
}));

describe("ContactSupport", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/resources/support");
    window.scrollTo = vi.fn();
    mockAuthState.status = "signed-out";
    mockAuthState.user = undefined;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders guest support view with sign-in gate, track ticket card, checklist, and steps", () => {
    render(<ContactSupport />);

    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(nav).getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(within(nav).getByRole("link", { name: "Resources" })).toHaveAttribute(
      "href",
      "/resources",
    );

    expect(screen.getByRole("heading", { level: 1, name: "Contact Support" })).toBeVisible();
    expect(screen.queryByLabelText(/Issue category/)).toBeNull();

    expect(screen.getByRole("link", { name: /Sign in to open a ticket/ })).toHaveAttribute(
      "href",
      "/login?next=%2Fresources%2Fsupport",
    );

    const aside = screen.getByRole("complementary", { name: "Support options" });
    expect(within(aside).getByRole("link", { name: "Track a ticket" })).toHaveAttribute(
      "href",
      "/account/support/tickets",
    );
    expect(within(aside).getByRole("link", { name: "Help Center" })).toHaveAttribute(
      "href",
      "/resources/help",
    );
    expect(within(aside).getByRole("link", { name: "Documentation" })).toHaveAttribute(
      "href",
      "/resources/docs",
    );
    expect(within(aside).getByRole("link", { name: "Project Guides" })).toHaveAttribute(
      "href",
      "/resources/guides",
    );

    const steps = screen.getByRole("region", { name: "How support works" });
    expect(within(steps).getByText("Send request")).toBeVisible();
    expect(within(steps).getByText("We review your issue")).toBeVisible();
    expect(within(steps).getByText("Follow up in your account")).toBeVisible();
  });

  it("renders support intake form with verified account readout when signed in", async () => {
    mockAuthState.status = "signed-in";
    mockAuthState.user = { id: "user-123", email: "maker@example.com" };

    render(<ContactSupport />);
    await waitFor(() => expect(screen.queryByText(/Loading your orders/)).toBeNull());

    expect(screen.getByText(/Account: maker@example.com/)).toBeVisible();
    expect(screen.getByLabelText("Issue category")).toBeVisible();
    expect(screen.getByLabelText("Subject")).toBeVisible();
    expect(screen.getByLabelText("Issue description")).toBeVisible();
    expect(screen.getByLabelText("Related order (optional)")).toBeVisible();
    expect(screen.getByLabelText("Related purchased project (optional)")).toBeVisible();
    expect(screen.getByLabelText("Attachment (optional)")).toBeVisible();
    expect(screen.getByRole("button", { name: "Send request" })).toBeVisible();
  });
});
