import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import Modal from "../Modal";

const renderModal = (props: Partial<React.ComponentProps<typeof Modal>> = {}) =>
  render(
    <Modal
      label="Confirm donation"
      title="Are you sure?"
      trigger={({ onClick }) => (
        <button type="button" onClick={onClick}>
          Open
        </button>
      )}
      {...props}
    >
      {props.children ?? <p>Modal body</p>}
    </Modal>,
  );

const dialog = () => screen.queryByRole("dialog");

describe("Modal", () => {
  it("opens from its trigger", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    renderModal({ onOpen });
    expect(dialog()).toBeNull();

    await user.click(screen.getByRole("button", { name: "Open" }));

    expect(dialog()).toBeInTheDocument();
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it("closes from the close button", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderModal({ isOpen: true, onClose });
    expect(dialog()).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close dialog" }));

    await waitFor(() => expect(dialog()).toBeNull());
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("closes on Escape", async () => {
    const user = userEvent.setup();
    renderModal({ isOpen: true });
    expect(dialog()).toBeInTheDocument();

    await user.keyboard("{Escape}");

    await waitFor(() => expect(dialog()).toBeNull());
  });

  it("hands its content a way to close it", async () => {
    const user = userEvent.setup();
    renderModal({
      isOpen: true,
      hideCloseButton: true,
      children: ({ closeModal }) => (
        <button type="button" onClick={closeModal}>
          Cancel
        </button>
      ),
    });
    expect(dialog()).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    await waitFor(() => expect(dialog()).toBeNull());
  });
});
