import "@testing-library/jest-dom/vitest";

import client from "@client";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";

import { server } from "./server";

// jsdom applies CORS to XMLHttpRequest, which rejects every mocked response
// from another origin. Node's fetch has no such check.
client.defaults.adapter = "fetch";

// jsdom has no ResizeObserver, which Headless UI uses to place floating panels
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
});

afterAll(() => {
  server.close();
});
