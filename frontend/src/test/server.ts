import { act } from "@testing-library/react";
import { setupServer } from "msw/node";
import type { MockInstance } from "vitest";

/**
 * Mock network for tests. It starts with no handlers, so each test adds
 * the responses it needs with `server.use(...)`. A request nothing handles
 * is logged as an MSW error and reaches the code under test as a network
 * error. That does not fail the test by itself, so assert on the outcome.
 */
export const server = setupServer();

/** Matches VITE_API_BASE_URL in the `test.env` block of vite.config.ts */
export const API = "http://api.test";

/**
 * Wait until every request a `vi.spyOn(client, …)` spy has seen is answered
 * and the code that handles the answer has run.
 */
export async function settle(spy: Pick<MockInstance, "mock">): Promise<void> {
  await act(async () => {
    await Promise.allSettled(spy.mock.results.map((result) => result.value));
    // The component's then/catch/finally handlers run after the request settles
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}
