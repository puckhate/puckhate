import client from "@client";
import { ExchangeRateProvider } from "@providers/ExchangeRateProvider";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import {
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from "vitest";

import { buildCharity } from "../../../../test/factories";
import { API, server } from "../../../../test/server";
import LogDonation from "../LogDonation";

const RECEIPTS_URL = `${API}/receipts/`;
const DONATIONS_URL = `${API}/donations/`;

const renderForm = () =>
  render(
    <ExchangeRateProvider>
      <LogDonation charities={[buildCharity({ name: "Trans Lifeline" })]} />
    </ExchangeRateProvider>,
  );

// Rejected files never reach the dropzone if user-event filters them first
const setupUser = () => userEvent.setup({ applyAccept: false });

const receipt = (type = "image/png", name = "receipt.png") =>
  new File(["receipt"], name, { type });

const receiptInput = () =>
  screen.getByLabelText("Upload your donation receipt");

const submitButton = () =>
  screen.getByRole("button", { name: "Submit Donation" });

let post: MockInstance<typeof client.post>;

beforeEach(() => {
  post = vi.spyOn(client, "post");
});

/**
 * Names of the files sent to the receipts endpoint. Read from the client
 * call, because the multipart body jsdom builds can't be read back in an MSW
 * handler.
 */
const uploadedFiles = () =>
  post.mock.calls
    .filter(([url]) => url === RECEIPTS_URL)
    .map(([, body]) => ((body as FormData).get("file") as File).name);

const donationRequests = () =>
  post.mock.calls.filter(([url]) => url === DONATIONS_URL);

const mockReceipts = () =>
  server.use(
    http.post(RECEIPTS_URL, () =>
      HttpResponse.json(
        { token: "receipt-token", created: "2026-01-10T12:00:00Z" },
        { status: 201 },
      ),
    ),
  );

/** Accept donations and record the bodies received */
const mockDonations = () => {
  const sent: unknown[] = [];
  server.use(
    http.post(DONATIONS_URL, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json({}, { status: 201 });
    }),
  );
  return sent;
};

const fillForm = async (user: ReturnType<typeof setupUser>) => {
  await user.type(screen.getByLabelText(/Amount Donated/), "25");
  await user.type(
    screen.getByRole("combobox", { name: "Charity" }),
    "  Trans Lifeline  ",
  );
  await user.type(screen.getByLabelText("Your Name"), " Sam ");
};

/** Paste into the page, as a screenshot pasted from the clipboard would */
const paste = (items: Partial<DataTransferItem>[]) =>
  act(() => {
    const event = new Event("paste", { cancelable: true });
    Object.defineProperty(event, "clipboardData", { value: { items } });
    window.dispatchEvent(event);
  });

describe("LogDonation", () => {
  it("uploads the receipt, then submits the donation that claims it", async () => {
    const user = setupUser();
    mockReceipts();
    const sent = mockDonations();
    renderForm();
    expect(submitButton()).toBeDisabled();

    await user.upload(receiptInput(), receipt());

    expect(
      await screen.findByText("Donation Receipt Accepted!"),
    ).toBeInTheDocument();
    expect(uploadedFiles()).toEqual(["receipt.png"]);

    await fillForm(user);
    await user.click(submitButton());

    expect(
      await screen.findByText("Thank you! Your donation has been logged."),
    ).toBeInTheDocument();
    expect(sent).toEqual([
      {
        amount: 25,
        charity: "Trans Lifeline",
        name: "Sam",
        receipt: "receipt-token",
        currency: "USD",
      },
    ]);
  });

  it("sends the visitor's currency", async () => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("en-CA");
    const user = setupUser();
    mockReceipts();
    const sent = mockDonations();
    renderForm();

    await user.upload(receiptInput(), receipt());
    await screen.findByText("Donation Receipt Accepted!");
    await fillForm(user);
    await user.click(submitButton());

    await waitFor(() =>
      expect(sent).toEqual([expect.objectContaining({ currency: "CAD" })]),
    );
  });

  it("requires an amount and a charity", async () => {
    const user = setupUser();
    mockReceipts();
    renderForm();
    await user.upload(receiptInput(), receipt());
    await screen.findByText("Donation Receipt Accepted!");

    await user.click(submitButton());

    expect(
      await screen.findByText("Amount donated is required"),
    ).toBeInTheDocument();
    expect(screen.getByText("Charity is required")).toBeInTheDocument();
    expect(donationRequests()).toEqual([]);
  });

  it("rejects an amount of zero", async () => {
    const user = setupUser();
    mockReceipts();
    renderForm();
    await user.upload(receiptInput(), receipt());
    await screen.findByText("Donation Receipt Accepted!");

    await user.type(screen.getByLabelText(/Amount Donated/), "0");
    await user.click(submitButton());

    expect(
      await screen.findByText("Amount must be greater than zero"),
    ).toBeInTheDocument();
    expect(donationRequests()).toEqual([]);
  });

  it("keeps the form when the donation fails to save", async () => {
    const user = setupUser();
    mockReceipts();
    server.use(
      http.post(DONATIONS_URL, () => HttpResponse.json({}, { status: 400 })),
    );
    renderForm();
    await user.upload(receiptInput(), receipt());
    await screen.findByText("Donation Receipt Accepted!");
    await fillForm(user);

    await user.click(submitButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We couldn't record your donation. Please try again.",
    );
    expect(submitButton()).toBeEnabled();
  });

  it("lets the visitor try again when the upload fails", async () => {
    const user = setupUser();
    server.use(
      http.post(RECEIPTS_URL, () => HttpResponse.json({}, { status: 400 })),
    );
    renderForm();

    await user.upload(receiptInput(), receipt());

    expect(
      await screen.findByText(
        "That receipt could not be uploaded. Please try again.",
      ),
    ).toBeInTheDocument();
    expect(receiptInput()).toBeInTheDocument();
    expect(submitButton()).toBeDisabled();
  });

  it("rejects a file that is not an image or PDF", async () => {
    const user = setupUser();
    renderForm();

    await user.upload(receiptInput(), receipt("text/plain", "receipt.txt"));

    expect(
      await screen.findByText("Only image and PDF files are accepted."),
    ).toBeInTheDocument();
    expect(uploadedFiles()).toEqual([]);
  });

  it("rejects a file over the size limit", async () => {
    const user = setupUser();
    const file = receipt();
    Object.defineProperty(file, "size", { value: 11 * 1024 * 1024 });
    renderForm();

    await user.upload(receiptInput(), file);

    expect(
      await screen.findByText("File is too large. Maximum size is 10MB."),
    ).toBeInTheDocument();
    expect(uploadedFiles()).toEqual([]);
  });

  it("uploads a pasted screenshot", async () => {
    mockReceipts();
    renderForm();

    paste([
      { kind: "string", type: "text/plain" },
      {
        kind: "file",
        type: "image/png",
        getAsFile: () => receipt("image/png", "pasted.png"),
      },
    ]);

    expect(
      await screen.findByText("Donation Receipt Accepted!"),
    ).toBeInTheDocument();
    expect(uploadedFiles()).toEqual(["pasted.png"]);
  });

  it("rejects a paste with no image", () => {
    renderForm();

    paste([{ kind: "string", type: "text/plain" }]);

    expect(
      screen.getByText("Only image and PDF files are accepted."),
    ).toBeInTheDocument();
    expect(uploadedFiles()).toEqual([]);
  });
});
