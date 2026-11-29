import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Form, Formik } from "formik";
import { describe, expect, it } from "vitest";

import TextField from "../TextField";

const renderField = () =>
  render(
    <Formik
      initialValues={{ name: "" }}
      validate={(values) => (values.name ? {} : { name: "Name is required" })}
      onSubmit={() => {}}
    >
      <Form>
        <TextField name="name" label="Your Name" help="Shown publicly" />
      </Form>
    </Formik>,
  );

const input = () => screen.getByRole("textbox", { name: "Your Name" });

describe("TextField", () => {
  it("binds the value to the form", async () => {
    const user = userEvent.setup();
    renderField();

    await user.type(input(), "Sam");

    expect(input()).toHaveValue("Sam");
  });

  it("shows the error once the field is touched", async () => {
    const user = userEvent.setup();
    renderField();
    expect(screen.queryByRole("alert")).toBeNull();

    await user.click(input());
    await user.tab();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Name is required",
    );
    expect(input()).toBeInvalid();
    expect(input()).toHaveAccessibleDescription(
      "Shown publicly Name is required",
    );
  });
});
