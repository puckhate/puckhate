import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Charity } from "@types";
import { useReducedMotion } from "motion/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { buildCharity } from "../../../../../../test/factories";
import CharityPickerModal from "../CharityPickerModal";

vi.mock("motion/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("motion/react")>()),
  useReducedMotion: vi.fn(),
}));

const CHARITIES = [
  buildCharity({ name: "Trans Lifeline", url: "https://translifeline.org" }),
  buildCharity({
    name: "Rainbow Railroad",
    url: "https://rainbowrailroad.org",
  }),
  buildCharity({ name: "Local Group", url: "" }),
];

/** Make the reel settle on the charity at this index */
const pick = (index: number) =>
  vi.spyOn(Math, "random").mockReturnValue(index / CHARITIES.length);

const renderPicker = (charities: Charity[] = CHARITIES) =>
  render(
    <MemoryRouter>
      <CharityPickerModal charities={charities} />
    </MemoryRouter>,
  );

const openButton = () =>
  screen.getByRole("button", { name: "Get a Suggestion" });

const dialog = () => screen.queryByRole("dialog");

const suggestion = (name: string) =>
  screen.queryByRole("link", {
    name: `Donate to ${name} (opens in a new tab)`,
  });

// An <a> with no href has no link role, so find it by its text
const visitCharity = () => screen.getByText("Visit Charity").closest("a");

const spinAgain = () => screen.getByRole("button", { name: "Spin Again" });

// jsdom doesn't navigate; stop it logging every followed link
const preventNavigation = (event: MouseEvent) => event.preventDefault();

beforeEach(() => {
  vi.mocked(useReducedMotion).mockReturnValue(true);
  window.addEventListener("click", preventNavigation);
});

afterEach(() => {
  window.removeEventListener("click", preventNavigation);
});

describe("CharityPickerModal", () => {
  it("links to the full list when there are no charities", () => {
    renderPicker([]);

    expect(
      screen.getByRole("link", { name: "Get a Suggestion" }),
    ).toHaveAttribute("href", "/charities");
  });

  it("suggests a charity and links to its site", async () => {
    const user = userEvent.setup();
    pick(0);
    renderPicker();

    await user.click(openButton());

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(suggestion("Trans Lifeline")).toHaveAttribute(
      "href",
      "https://translifeline.org",
    );
    expect(visitCharity()).toHaveAttribute("href", "https://translifeline.org");
    expect(visitCharity()).not.toHaveAttribute("aria-disabled");
  });

  it("spins again for a new suggestion", async () => {
    const user = userEvent.setup();
    pick(0);
    renderPicker();
    await user.click(openButton());
    await screen.findByRole("dialog");

    pick(1);
    await user.click(spinAgain());

    expect(suggestion("Rainbow Railroad")).toBeInTheDocument();
    expect(suggestion("Trans Lifeline")).toBeNull();
    expect(visitCharity()).toHaveAttribute(
      "href",
      "https://rainbowrailroad.org",
    );
  });

  it("closes when the suggestion is followed, and opens again", async () => {
    const user = userEvent.setup();
    pick(0);
    renderPicker();
    await user.click(openButton());
    await screen.findByRole("dialog");

    await user.click(suggestion("Trans Lifeline") as HTMLElement);

    await waitFor(() => expect(dialog()).toBeNull());

    await user.click(openButton());

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("closes when Visit Charity is followed", async () => {
    const user = userEvent.setup();
    pick(0);
    renderPicker();
    await user.click(openButton());
    await screen.findByRole("dialog");

    await user.click(visitCharity() as HTMLElement);

    await waitFor(() => expect(dialog()).toBeNull());
  });

  it("names a charity with no site without linking to it", async () => {
    const user = userEvent.setup();
    pick(2);
    renderPicker();

    await user.click(openButton());
    await screen.findByRole("dialog");

    expect(screen.getByText("Local Group")).toBeInTheDocument();
    expect(suggestion("Local Group")).toBeNull();
    expect(visitCharity()).toHaveAttribute("aria-disabled", "true");
    expect(spinAgain()).toBeEnabled();
  });

  describe("with motion", () => {
    beforeEach(() => {
      vi.mocked(useReducedMotion).mockReturnValue(false);
      // The reel times itself with setTimeout and performance.now
      vi.useFakeTimers({
        toFake: ["setTimeout", "clearTimeout", "performance"],
      });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("holds the buttons until the reel settles", async () => {
      pick(1);
      renderPicker();
      // The dialog module loads after first paint
      await act(() => vi.dynamicImportSettled());

      fireEvent.click(openButton());

      expect(dialog()).toBeInTheDocument();
      expect(suggestion("Rainbow Railroad")).toBeNull();
      expect(visitCharity()).toHaveAttribute("aria-disabled", "true");
      expect(spinAgain()).toBeDisabled();

      act(() => {
        vi.advanceTimersByTime(1500);
      });

      expect(suggestion("Rainbow Railroad")).toBeInTheDocument();
      expect(visitCharity()).toHaveAttribute(
        "href",
        "https://rainbowrailroad.org",
      );
      expect(spinAgain()).toBeEnabled();
    });
  });
});
