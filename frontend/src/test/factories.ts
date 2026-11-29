import type { Charity, Donation, PaginatedResults, SiteStats } from "@types";

let nextId = 1;

/**
 * Build an approved charity; pass only the fields a test cares about
 */
export function buildCharity(overrides: Partial<Charity> = {}): Charity {
  const id = nextId;
  nextId += 1;
  return {
    id,
    name: `Charity ${id}`,
    url: `https://charity-${id}.example.org`,
    ...overrides,
  };
}

/**
 * Build a verified donation of $25 USD
 */
export function buildDonation(overrides: Partial<Donation> = {}): Donation {
  const id = nextId;
  nextId += 1;
  return {
    id,
    created: "2026-01-10T12:00:00Z",
    amount: "25.00",
    name: `Donor ${id}`,
    charity: "Test Charity",
    ...overrides,
  };
}

/**
 * Build the GET /api/stats/ response: four donations totalling $100 USD
 */
export function buildStats(overrides: Partial<SiteStats> = {}): SiteStats {
  return {
    verified_total: "100.00",
    verified_count: 4,
    largest_donation: "40.00",
    charities_donated_to: 3,
    ca_exchange_rate: "1.5000",
    ...overrides,
  };
}

/**
 * Wrap results in a DRF limit/offset page. Pass `next` to signal another page.
 */
export function buildPage<T>(
  results: T[],
  overrides: Partial<PaginatedResults<T>> = {},
): PaginatedResults<T> {
  return {
    count: results.length,
    next: null,
    previous: null,
    results,
    ...overrides,
  };
}
