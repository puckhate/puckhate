import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Form, Formik } from "formik";
import { describe, expect, it } from "vitest";

import ComboboxField from "../ComboboxField";

const OPTIONS = ["Trans Lifeline", "The Trevor Project", "Rainbow Railroad"];

const renderField = () => {
  const submitted: { charity?: string } = {};
  render(
    <Formik
      initialValues={{ charity: "" }}
      validate={(values) =>
        values.charity ? {} : { charity: "Charity is required" }
      }
      onSubmit={(values) => {
        submitted.charity = values.charity;
      }}
    >
      <Form>
        <ComboboxField
          name="charity"
          label="Charity"
          options={OPTIONS}
          help="Pick one or type your own"
          required
        />
        <button type="submit">Submit</button>
      </Form>
    </Formik>,
  );
  return submitted;
};

const input = () => screen.getByRole("combobox", { name: "Charity" });

describe("ComboboxField", () => {
  it("suggests nothing until the user types", async () => {
    const user = userEvent.setup();
    renderField();

    await user.click(input());

    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });

  it("suggests options containing the typed text", async () => {
    const user = userEvent.setup();
    renderField();

    await user.type(input(), "tr");

    const options = await screen.findAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual([
      "Trans Lifeline",
      "The Trevor Project",
    ]);
  });

  it("commits a chosen suggestion", async () => {
    const user = userEvent.setup();
    const submitted = renderField();

    await user.type(input(), "rain");
    await user.click(
      await screen.findByRole("option", { name: "Rainbow Railroad" }),
    );
    await user.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(submitted.charity).toBe("Rainbow Railroad"));
  });

  it("commits free text that matches no suggestion", async () => {
    const user = userEvent.setup();
    const submitted = renderField();

    await user.type(input(), "A New Charity");
    await user.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(submitted.charity).toBe("A New Charity"));
  });

  it("shows the error and marks the input invalid", async () => {
    const user = userEvent.setup();
    renderField();

    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Charity is required",
    );
    expect(input()).toBeInvalid();
    expect(input()).toHaveAccessibleDescription(
      "Pick one or type your own Charity is required",
    );
  });

  it("links its help text", () => {
    renderField();

    expect(input()).toHaveAccessibleDescription("Pick one or type your own");
  });
});
