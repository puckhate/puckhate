import { render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";

import { buildCharity } from "../../test/factories";
import { API, server } from "../../test/server";
import CharitiesView from "../CharitiesView";

const CHARITIES_URL = `${API}/charities/`;

describe("CharitiesView", () => {
  it("links only the charities that have a site", async () => {
    server.use(
      http.get(CHARITIES_URL, () =>
        HttpResponse.json([
          buildCharity({ url: "https://translifeline.org" }),
          buildCharity({ name: "Local Group", url: "" }),
        ]),
      ),
    );
    render(<CharitiesView />);

    await screen.findByText("Local Group");

    const links = screen.getAllByRole("link", { name: "Visit Site" });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "https://translifeline.org");
  });

  it("says so when there are no charities", async () => {
    server.use(http.get(CHARITIES_URL, () => HttpResponse.json([])));
    render(<CharitiesView />);

    expect(
      await screen.findByText(/No charities have been added yet/),
    ).toBeInTheDocument();
  });

  it("shows an error when the list fails to load", async () => {
    server.use(
      http.get(CHARITIES_URL, () => HttpResponse.json({}, { status: 500 })),
    );
    render(<CharitiesView />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Failed to load charities",
    );
  });
});
