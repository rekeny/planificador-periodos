// T019 of spec 003 (RF-126, D125, D126, R1): the banner of a change that could not be saved can also
// say that the data could not be opened. The optional prop `message` chooses the text; with no prop
// it is `error.saveFailed`, as in every screen that already uses it (RF-085 of spec 001).
import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import "@/i18n";
import { SaveErrorBanner } from "@/ui/save-error-banner";
import { OPEN_FAILED } from "../../tests/support/database-start-harness";
import { SAVE_FAILED } from "../../tests/support/save-error-banner";

const style = (): unknown =>
  StyleSheet.flatten(screen.getByRole("alert").props.style);

describe("SaveErrorBanner", () => {
  it("RF-126: with no prop, as in its existing uses, it is an alert with the save message", async () => {
    await render(<SaveErrorBanner />);
    expect(screen.getByRole("alert")).toHaveTextContent(SAVE_FAILED);
    expect(screen.queryByText(OPEN_FAILED)).toBeNull();
  });

  it("RF-126 E-090: with message «error.saveFailed» it shows the save message", async () => {
    await render(<SaveErrorBanner message="error.saveFailed" />);
    expect(screen.getByRole("alert")).toHaveTextContent(SAVE_FAILED);
    expect(screen.queryByText(OPEN_FAILED)).toBeNull();
  });

  it("RF-126 E-099: with message «db.openFailed» it is an alert with that text and not the save one", async () => {
    await render(<SaveErrorBanner message="db.openFailed" />);
    expect(screen.getByRole("alert")).toHaveTextContent(OPEN_FAILED);
    expect(screen.queryByText(SAVE_FAILED)).toBeNull();
  });

  it("RF-126: both messages have the same look", async () => {
    const saved = await render(<SaveErrorBanner />);
    const look = style();
    await saved.unmount();
    await render(<SaveErrorBanner message="db.openFailed" />);
    expect(style()).toEqual(look);
  });
});
