import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readKnowledgeFilters, type ResourceSummary } from "@/resources/model";
import { suggestKnowledge } from "@/resources/repository";
import { ResourceSearchForm } from "./ResourceSearchForm";

vi.mock("@/resources/repository", () => ({
  suggestKnowledge: vi.fn(),
}));

const sampleEntries: ResourceSummary[] = [
  {
    slug: "sensor-integration",
    kind: "guide",
    discipline: "hardware",
    title: "Sensor integration and setup guide",
    summary: "Check pin assignments and voltage levels before integrating a sensor.",
  },
  {
    slug: "development-environment",
    kind: "guide",
    discipline: "software",
    title: "Setting up the development environment",
    summary: "Install the correct runtime, dependencies, and tools.",
  },
];

describe("ResourceSearchForm (Task 1 live search)", () => {
  const mockedSuggest = vi.mocked(suggestKnowledge);

  beforeEach(() => {
    vi.useFakeTimers();
    mockedSuggest.mockReset();
    window.history.replaceState(null, "", "/resources");
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function renderForm(search = "") {
    const filters = readKnowledgeFilters(new URLSearchParams(search));
    return render(<ResourceSearchForm path="/resources" filters={filters} />);
  }

  it("does not query before 2 characters and debounces requests by 275ms", async () => {
    mockedSuggest.mockResolvedValue(sampleEntries);
    renderForm();

    const input = screen.getByRole("combobox", {
      name: "Search guides, documentation, or help topics",
    });

    fireEvent.change(input, { target: { value: "s" } });
    await act(async () => {
      vi.advanceTimersByTime(350);
    });
    expect(mockedSuggest).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "se" } });
    await act(async () => {
      vi.advanceTimersByTime(250);
    });
    expect(mockedSuggest).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "sen" } });
    await act(async () => {
      vi.advanceTimersByTime(274);
    });
    expect(mockedSuggest).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(1);
      await Promise.resolve();
    });

    expect(mockedSuggest).toHaveBeenCalledTimes(1);
    expect(mockedSuggest.mock.calls[0]?.[0]).toMatchObject({ term: "sen" });
    expect(screen.getAllByRole("option")).toHaveLength(2);
  });

  it("aborts in-flight requests when typing continues and ignores stale results", async () => {
    let capturedSignal: AbortSignal | undefined;
    let resolveFirst!: (rows: ResourceSummary[]) => void;

    mockedSuggest.mockImplementationOnce(
      (_filters, signal) =>
        new Promise((resolve) => {
          capturedSignal = signal;
          resolveFirst = resolve;
        }),
    );
    mockedSuggest.mockResolvedValueOnce([sampleEntries[1]]);

    renderForm();
    const input = screen.getByRole("combobox");

    fireEvent.change(input, { target: { value: "se" } });
    await act(async () => {
      vi.advanceTimersByTime(275);
    });

    expect(capturedSignal?.aborted).toBe(false);
    expect(screen.getByRole("status").textContent).toBe("Searching resources…");

    fireEvent.change(input, { target: { value: "dev" } });
    expect(capturedSignal?.aborted).toBe(true);

    await act(async () => {
      resolveFirst([sampleEntries[0]]);
      vi.advanceTimersByTime(275);
      await Promise.resolve();
    });

    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(1);
    expect(options[0]?.textContent).toContain("Setting up the development environment");
  });

  it("handles empty and error states cleanly", async () => {
    mockedSuggest.mockResolvedValueOnce([]);
    renderForm();
    const input = screen.getByRole("combobox");

    fireEvent.change(input, { target: { value: "zz" } });
    await act(async () => {
      vi.advanceTimersByTime(275);
      await Promise.resolve();
    });
    expect(screen.getByRole("status").textContent).toBe("No suggestions match this search.");

    mockedSuggest.mockRejectedValueOnce(new Error("Resources are temporarily unavailable."));
    fireEvent.change(input, { target: { value: "er" } });
    await act(async () => {
      vi.advanceTimersByTime(275);
      await Promise.resolve();
    });
    expect(screen.getByRole("status").textContent).toBe("Resources are temporarily unavailable.");
  });

  it("supports keyboard navigation and updates URL without full-page reload on submit", async () => {
    mockedSuggest.mockResolvedValue(sampleEntries);
    const pushSpy = vi.spyOn(window.history, "pushState");
    renderForm();
    const input = screen.getByRole("combobox");

    fireEvent.change(input, { target: { value: "se" } });
    await act(async () => {
      vi.advanceTimersByTime(275);
      await Promise.resolve();
    });

    expect(input.getAttribute("aria-expanded")).toBe("true");

    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(screen.getAllByRole("option")[0]?.getAttribute("aria-selected")).toBe("true");

    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(screen.getAllByRole("option")[1]?.getAttribute("aria-selected")).toBe("true");

    fireEvent.keyDown(input, { key: "Escape" });
    expect(input.getAttribute("aria-expanded")).toBe("false");

    const form = screen.getByRole("search");
    fireEvent.submit(form);
    expect(pushSpy).toHaveBeenCalledWith(null, "", "/resources?q=se");
    expect(window.location.search).toBe("?q=se");
  });
});
