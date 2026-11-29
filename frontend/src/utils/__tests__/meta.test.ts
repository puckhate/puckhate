import type { MetaDescriptor } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { routeMeta } from "../meta";

const SITE = "https://puckhate.test";

type Tag = Record<string, unknown>;

const content = (
  tags: MetaDescriptor[],
  key: "name" | "property",
  value: string,
) => (tags as Tag[]).find((tag) => tag[key] === value)?.content;

const canonical = (tags: MetaDescriptor[]) =>
  tags.find((tag) => "rel" in tag && tag.rel === "canonical");

const jsonLd = (tags: MetaDescriptor[]) =>
  tags.find((tag) => "script:ld+json" in tag);

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("routeMeta", () => {
  it("builds absolute, slash-free URLs from the site URL", () => {
    const tags = routeMeta("/about");

    expect(canonical(tags)).toEqual({
      tagName: "link",
      rel: "canonical",
      href: `${SITE}/about`,
    });
    expect(content(tags, "property", "og:url")).toBe(`${SITE}/about`);
    expect(content(tags, "property", "og:image")).toBe(`${SITE}/og.png`);
  });

  it("gives the home page a trailing slash", () => {
    expect(canonical(routeMeta("/"))).toMatchObject({ href: `${SITE}/` });
  });

  it("marks the 404 page noindex and gives it no URL", () => {
    const tags = routeMeta("*");

    expect(content(tags, "name", "robots")).toBe("noindex, follow");
    expect(canonical(tags)).toBeUndefined();
    expect(content(tags, "property", "og:url")).toBeUndefined();
  });

  it("leaves out every absolute URL when the site URL is unset", async () => {
    vi.stubEnv("VITE_SITE_URL", "");
    vi.resetModules();
    const { routeMeta: unsetRouteMeta } = await import("../meta");

    const tags = unsetRouteMeta("/about");

    expect(canonical(tags)).toBeUndefined();
    expect(content(tags, "property", "og:url")).toBeUndefined();
    expect(content(tags, "property", "og:image")).toBeUndefined();
    expect(jsonLd(tags)).toBeUndefined();
  });
});
