import { describe, expect, it } from "vitest";
import {
  disciplines,
  docTopics,
  filterHref,
  guideTopics,
  readKnowledgeFilters,
  resourceLibraryRoutes,
} from "./model";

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

  it.each(guideTopics)("round-trips guide topic %s cleanly", (topic) => {
    const filters = readKnowledgeFilters(new URLSearchParams({ topic }), "guide");
    expect(filters).toMatchObject({ kind: "guide", guideTopic: topic, helpTopic: null });
    expect(filterHref(resourceLibraryRoutes.guide, filters)).toBe(
      `/resources/guides?topic=${topic}`,
    );
  });

  it("ignores unknown guide topics cleanly", () => {
    const filters = readKnowledgeFilters(new URLSearchParams({ topic: "unknown" }), "guide");
    expect(filters.guideTopic).toBeNull();
    expect(filterHref(resourceLibraryRoutes.guide, filters)).toBe("/resources/guides");
  });

  it.each(docTopics)("round-trips documentation topic %s cleanly", (topic) => {
    const filters = readKnowledgeFilters(new URLSearchParams({ topic }), "doc");
    expect(filters).toMatchObject({ kind: "doc", docTopic: topic, guideTopic: null });
    expect(filterHref(resourceLibraryRoutes.doc, filters)).toBe(`/resources/docs?topic=${topic}`);
  });

  it("ignores unknown documentation topics cleanly", () => {
    const filters = readKnowledgeFilters(new URLSearchParams({ topic: "bogus" }), "doc");
    expect(filters.docTopic).toBeNull();
    expect(filterHref(resourceLibraryRoutes.doc, filters)).toBe("/resources/docs");
  });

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
