import { ExchangeRateProvider } from "@providers/ExchangeRateProvider";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { buildDonation, buildPage } from "../../test/factories";
import { API, server } from "../../test/server";
import DonationsView from "../DonationsView";

const DONATIONS_URL = `${API}/donations/`;

const renderDonations = () =>
  render(
    <ExchangeRateProvider>
      <DonationsView />
    </ExchangeRateProvider>,
  );

const viewMore = () => screen.queryByRole("button", { name: "View More" });

beforeEach(() => {
  server.use(
    http.get(`${API}/exchange-rate/`, () =>
      HttpResponse.json({ ca_exchange_rate: "1.5000" }),
    ),
  );
});

describe("DonationsView", () => {
  it("asks for the first page and lists its donations", async () => {
    let params: Record<string, string> | undefined;
    server.use(
      http.get(DONATIONS_URL, ({ request }) => {
        params = Object.fromEntries(new URL(request.url).searchParams);
        return HttpResponse.json(
          buildPage([
            buildDonation({
              name: "Sam",
              charity: "Trans Lifeline",
              amount: "25.00",
            }),
          ]),
        );
      }),
    );
    renderDonations();

    expect(await screen.findByText("Sam")).toBeInTheDocument();
    expect(params).toEqual({ limit: "20", offset: "0" });
    expect(screen.getByText("Trans Lifeline")).toBeInTheDocument();
    expect(screen.getByText("$25")).toBeInTheDocument();
    expect(viewMore()).toBeNull();
  });

  it("appends the next page when asked", async () => {
    const offsets: string[] = [];
    server.use(
      http.get(DONATIONS_URL, ({ request }) => {
        const offset = new URL(request.url).searchParams.get("offset") ?? "";
        offsets.push(offset);
        return offset === "0"
          ? HttpResponse.json(
              buildPage([buildDonation({ name: "First" })], {
                next: `${DONATIONS_URL}?limit=20&offset=20`,
              }),
            )
          : HttpResponse.json(buildPage([buildDonation({ name: "Second" })]));
      }),
    );
    const user = userEvent.setup();
    renderDonations();
    await screen.findByText("First");

    await user.click(screen.getByRole("button", { name: "View More" }));

    expect(await screen.findByText("Second")).toBeInTheDocument();
    expect(screen.getByText("First")).toBeInTheDocument();
    expect(offsets).toEqual(["0", "20"]);
    expect(viewMore()).toBeNull();
  });

  it("converts amounts for Canadian visitors", async () => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("en-CA");
    server.use(
      http.get(DONATIONS_URL, () =>
        HttpResponse.json(buildPage([buildDonation({ amount: "20.00" })])),
      ),
    );
    renderDonations();

    expect(await screen.findByText("$30")).toBeInTheDocument();
  });

  it("says so when there are no donations", async () => {
    server.use(http.get(DONATIONS_URL, () => HttpResponse.json(buildPage([]))));
    renderDonations();

    expect(
      await screen.findByText(/No verified donations yet/),
    ).toBeInTheDocument();
  });

  it("shows an error when the list fails to load", async () => {
    server.use(
      http.get(DONATIONS_URL, () => HttpResponse.json({}, { status: 500 })),
    );
    renderDonations();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Failed to load donations",
    );
  });
});
