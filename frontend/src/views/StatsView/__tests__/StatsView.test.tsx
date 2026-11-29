import client from "@client";
import { ExchangeRateProvider } from "@providers/ExchangeRateProvider";
import { render, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { buildDonation, buildPage, buildStats } from "../../../test/factories";
import { API, server, settle } from "../../../test/server";
import StatsView from "../StatsView";

const STATS_URL = `${API}/stats/`;
const DONATIONS_URL = `${API}/donations/`;

const renderStats = () =>
  render(
    <ExchangeRateProvider>
      <StatsView />
    </ExchangeRateProvider>,
  );

/** The value shown above a stat card's title */
const stat = (title: string) =>
  screen.getByText(title).previousElementSibling?.textContent;

beforeEach(() => {
  server.use(
    http.get(`${API}/exchange-rate/`, () =>
      HttpResponse.json({ ca_exchange_rate: "1.5000" }),
    ),
  );
});

describe("StatsView", () => {
  it("shows the campaign totals", async () => {
    server.use(
      http.get(STATS_URL, () =>
        HttpResponse.json(
          buildStats({
            verified_total: "1000.00",
            verified_count: 4,
            largest_donation: "400.00",
            charities_donated_to: 3,
          }),
        ),
      ),
      http.get(DONATIONS_URL, () => HttpResponse.json(buildPage([]))),
    );
    renderStats();

    await screen.findByText("Total Donations");

    expect(stat("Total Donations")).toBe("4");
    expect(stat("Total Raised (USD)")).toBe("$1,000");
    expect(stat("Charities Supported")).toBe("3");
    expect(stat("Avg. Donation (USD)")).toBe("$250");
    expect(stat("Largest Donation")).toBe("$400");
  });

  it("shows a zero average before any donations", async () => {
    server.use(
      http.get(STATS_URL, () =>
        HttpResponse.json(
          buildStats({
            verified_total: "0",
            verified_count: 0,
            largest_donation: null,
          }),
        ),
      ),
      http.get(DONATIONS_URL, () => HttpResponse.json(buildPage([]))),
    );
    renderStats();

    await screen.findByText("Total Donations");

    expect(stat("Avg. Donation (USD)")).toBe("$0");
    expect(stat("Largest Donation")).toBe("$0");
  });

  it("converts totals for Canadian visitors", async () => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("en-CA");
    server.use(
      http.get(STATS_URL, () =>
        HttpResponse.json(
          buildStats({ verified_total: "100.00", verified_count: 2 }),
        ),
      ),
      http.get(DONATIONS_URL, () => HttpResponse.json(buildPage([]))),
    );
    renderStats();

    await screen.findByText("Total Raised (CAD)");

    await waitFor(() => expect(stat("Total Raised (CAD)")).toBe("$150"));
    expect(stat("Avg. Donation (CAD)")).toBe("$75");
  });

  it("asks for the top three donations", async () => {
    let params: Record<string, string> | undefined;
    server.use(
      http.get(STATS_URL, () => HttpResponse.json(buildStats())),
      http.get(DONATIONS_URL, ({ request }) => {
        params = Object.fromEntries(new URL(request.url).searchParams);
        return HttpResponse.json(
          buildPage([
            buildDonation({
              name: "Sam",
              amount: "40.00",
              charity: "Trans Lifeline",
            }),
            buildDonation({ name: "Alex", amount: "30.00" }),
          ]),
        );
      }),
    );
    renderStats();

    expect(await screen.findByText("Sam")).toBeInTheDocument();
    expect(params).toEqual({ top: "true", limit: "3" });
    expect(screen.getByText("Alex")).toBeInTheDocument();
  });

  it("hides the leaders section when there are no donations", async () => {
    server.use(
      http.get(STATS_URL, () => HttpResponse.json(buildStats())),
      http.get(DONATIONS_URL, () => HttpResponse.json(buildPage([]))),
    );
    renderStats();
    expect(
      screen.getByRole("heading", { name: "League Leaders" }),
    ).toBeInTheDocument();

    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "League Leaders" }),
      ).toBeNull(),
    );
  });

  it("keeps the placeholders when the stats fail to load", async () => {
    server.use(
      http.get(STATS_URL, () => HttpResponse.json({}, { status: 500 })),
      http.get(DONATIONS_URL, () => HttpResponse.json(buildPage([]))),
    );
    const get = vi.spyOn(client, "get");
    renderStats();

    await settle(get);

    expect(get).toHaveBeenCalledWith(STATS_URL, expect.anything());
    expect(screen.queryByText("Total Donations")).toBeNull();
  });
});
