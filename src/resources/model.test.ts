import { describe, expect, it } from "vitest";
import { disciplines, filterHref, readKnowledgeFilters, resourceLibraryRoutes } from "./model";

describe("resource discipline filters", () => {
  it.each(disciplines)(
    "round-trips %s, a search term and a page through the guide URL",
    (discipline) => {
      const filters = readKnowledgeFilters(
        new URLSearchParams({ q: "sensor setup", discipline, page: "2" }),
        "guide",
      );
      expect(filters).toMatchObject({ kind: "guide", term: "sensor setup", discipline, page: 2 });
      expect(filterHref(resourceLibraryRoutes.guide, filters)).toBe(
        "/resources/guides?q=sensor+setup&discipline=" + discipline + "&page=2",
      );
    },
  );

  it.each(["robotics", "Hardware", "hardware/software", " "])(
    "ignores the unsupported discipline %j and resets pagination",
    (discipline) => {
      const filters = readKnowledgeFilters(
        new URLSearchParams({ q: "assembly", discipline, page: "99" }),
        "doc",
      );
      expect(filters).toMatchObject({ kind: "doc", term: "assembly", discipline: null, page: 1 });
      expect(filterHref(resourceLibraryRoutes.doc, filters)).toBe("/resources/docs?q=assembly");
    },
  );

  it("keeps page links when no discipline is selected", () => {
    expect(readKnowledgeFilters(new URLSearchParams({ page: "3" }), "guide")).toMatchObject({
      discipline: null,
      page: 3,
    });
  });
});
