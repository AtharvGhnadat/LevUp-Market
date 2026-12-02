import { describe, expect, it } from "vitest";
import {
  searchIndex,
  faqItems,
  faqCategories,
  projectDomains,
  packageComparison,
  documentationSections,
} from "@/data/resources-data";

describe("Resources Data & Knowledge Base", () => {
  it("provides a valid search index with non-empty metadata", () => {
    expect(searchIndex.length).toBeGreaterThan(15);
    for (const item of searchIndex) {
      expect(item.id).toBeTruthy();
      expect(item.title.trim().length).toBeGreaterThan(3);
      expect(item.description.trim().length).toBeGreaterThan(10);
      expect(["guides", "documentation", "faq", "support"]).toContain(item.category);
      expect(item.href).toMatch(/^\/(?:resources|faq|dashboard)/);
      expect(item.tags.length).toBeGreaterThan(0);
    }
  });

  it("contains buyer FAQs mapped to known categories", () => {
    const validCatIds = new Set(faqCategories.map((c) => c.id));
    expect(faqItems.length).toBeGreaterThanOrEqual(10);

    for (const faq of faqItems) {
      expect(validCatIds.has(faq.category)).toBe(true);
      expect(faq.question).toMatch(/\?$/);
      expect(faq.answer.length).toBeGreaterThan(30);
      if (faq.actionHref) {
        expect(faq.actionHref.startsWith("/")).toBe(true);
      }
    }
  });

  it("provides 6 core engineering domains with hardware details", () => {
    expect(projectDomains).toHaveLength(6);
    for (const domain of projectDomains) {
      expect(domain.name).toBeTruthy();
      expect(domain.controllers.length).toBeGreaterThan(0);
      expect(domain.protocols.length).toBeGreaterThan(0);
      expect(domain.categorySlug).toBeTruthy();
    }
  });

  it("provides deliverables comparison matrix across all 3 tiers", () => {
    expect(packageComparison.length).toBeGreaterThanOrEqual(8);
    for (const row of packageComparison) {
      expect(row.deliverable).toBeTruthy();
      expect(row.description).toBeTruthy();
      expect(row.codeTier !== undefined).toBe(true);
      expect(row.kitTier !== undefined).toBe(true);
      expect(row.turnkeyTier !== undefined).toBe(true);
    }
  });

  it("includes all 4 core technical documentation sections", () => {
    expect(documentationSections).toHaveLength(4);
    const ids = documentationSections.map((s) => s.id);
    expect(ids).toContain("repository-structure");
    expect(ids).toContain("toolchain-setup");
    expect(ids).toContain("schematic-conventions");
    expect(ids).toContain("troubleshooting-matrix");
  });
});
