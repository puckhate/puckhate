import { describe, expect, it } from "vitest";

import {
  formatAsCurrency,
  formatAsLocaleDate,
  formatAsLocaleDateTime,
  formatAsNumber,
  nodeToText,
  toTitleCase,
} from "../text";

const US = { locale: "en-US", currency: "USD" };
const CA = { locale: "en-CA", currency: "CAD" };

describe("formatAsCurrency", () => {
  it("rounds to whole units", () => {
    expect(formatAsCurrency(1234.56, US)).toBe("$1,235");
  });

  it("formats in the given locale and currency", () => {
    expect(formatAsCurrency(1234, CA)).toBe("$1,234");
    expect(formatAsCurrency(1234, { locale: "en-US", currency: "CAD" })).toBe(
      "CA$1,234",
    );
  });

  it("returns only the symbol for a missing amount", () => {
    expect(formatAsCurrency(null, US)).toBe("$");
    expect(formatAsCurrency(undefined, US)).toBe("$");
  });
});

describe("formatAsNumber", () => {
  it("groups thousands and keeps up to two decimals", () => {
    expect(formatAsNumber(1234.567)).toBe("1,234.57");
    expect(formatAsNumber(7)).toBe("7");
  });

  it("returns an empty string for a missing value", () => {
    expect(formatAsNumber(null)).toBe("");
    expect(formatAsNumber(undefined)).toBe("");
  });
});

describe("date formatters", () => {
  it("return an empty string for a missing value", () => {
    expect(formatAsLocaleDate(null)).toBe("");
    expect(formatAsLocaleDateTime(undefined)).toBe("");
  });
});

describe("toTitleCase", () => {
  it("capitalizes each word", () => {
    expect(toTitleCase("answer HATE with help")).toBe("Answer Hate With Help");
  });

  it("returns an empty string for a missing value", () => {
    expect(toTitleCase()).toBe("");
  });
});

describe("nodeToText", () => {
  it("flattens nested elements to their text", () => {
    expect(
      nodeToText(
        <p>
          Donate to <strong>any</strong> charity, {3} times.
        </p>,
      ),
    ).toBe("Donate to any charity, 3 times.");
  });

  it("turns line breaks into paragraph breaks", () => {
    expect(
      nodeToText(
        <>
          First line
          <br />
          Second line
        </>,
      ),
    ).toBe("First line\n\nSecond line");
  });

  it("drops empty and boolean nodes", () => {
    expect(nodeToText([null, undefined, false, "  kept  "])).toBe("kept");
  });
});
