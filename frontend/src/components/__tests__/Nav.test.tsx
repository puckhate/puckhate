import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it } from "vitest";

import Nav from "../Nav";

describe("Nav", () => {
  it("opens the mobile menu and closes it after navigating", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Nav />
        <Routes>
          <Route path="/" element={<p>Home page</p>} />
          <Route path="/stats" element={<p>Stats page</p>} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getAllByRole("link", { name: "Stats" })).toHaveLength(1);

    await user.click(
      screen.getByRole("button", { name: "Toggle navigation menu" }),
    );

    const links = screen.getAllByRole("link", { name: "Stats" });
    expect(links).toHaveLength(2);

    await user.click(links[1]);

    expect(screen.getByText("Stats page")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getAllByRole("link", { name: "Stats" })).toHaveLength(1),
    );
  });
});
