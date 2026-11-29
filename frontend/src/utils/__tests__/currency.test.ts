import { describe, expect, it, vi } from "vitest";

import {
  CANONICAL_LOCALE_CURRENCY,
  convertFromUSD,
  getLocaleCurrency,
} from "../currency";

describe("getLocaleCurrency", () => {
  it.each([
    ["en-US", "USD"],
    ["en-CA", "CAD"],
    ["fr-CA", "CAD"],
    ["en-GB", "USD"],
    ["fr", "USD"],
  ])("%s → %s", (language, currency) => {
    vi.spyOn(navigator, "language", "get").mockReturnValue(language);

    expect(getLocaleCurrency()).toEqual({ locale: language, currency });
  });

  it("falls back to the canonical locale when the browser reports none", () => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("");

    expect(getLocaleCurrency()).toEqual(CANONICAL_LOCALE_CURRENCY);
  });
});

describe("convertFromUSD", () => {
  it("leaves USD amounts unchanged", () => {
    expect(convertFromUSD(100, 1.4, "USD")).toBe(100);
  });

  it("converts to CAD at the given rate", () => {
    expect(convertFromUSD(100, 1.4, "CAD")).toBeCloseTo(140);
  });
});
