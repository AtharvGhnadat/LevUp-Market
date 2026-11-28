import { expect, it } from "vitest";
import { estimateReadingMinutes } from "./reading-time";

it("estimates real word counts and omits missing text", () => {
  expect(estimateReadingMinutes(null)).toBeNull();
  expect(estimateReadingMinutes(" … ")).toBeNull();
  expect(estimateReadingMinutes("sensor setup")).toBe(1);
  expect(estimateReadingMinutes("sensor ".repeat(220))).toBe(1);
  expect(estimateReadingMinutes("sensor ".repeat(221))).toBe(2);
});
