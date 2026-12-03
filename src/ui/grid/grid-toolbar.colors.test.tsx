// T005 of spec 002 (RF-099, RF-076): the disabled grey of a toolbar button is the constant
// LOCKED_TEXT, which keeps the colour the toolbar drew before (#9ca3af).
import "@/i18n";
import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { GridButtons } from "@/ui/grid/grid-toolbar";
import { LOCKED_TEXT } from "@/ui/theme/grid-colors";

async function disabledColour(): Promise<unknown> {
  await render(
    <GridButtons
      canUndo={false}
      canRemoveOvertime={false}
      onUndo={jest.fn()}
      onAddOvertime={jest.fn()}
      onRemoveOvertime={jest.fn()}
    />,
  );
  const text = screen.getByText("Deshacer");
  return StyleSheet.flatten(text.props.style).color;
}

describe("grid toolbar colours", () => {
  it("RF-076: a disabled button keeps the grey it drew before, #9ca3af", async () => {
    expect(await disabledColour()).toBe("#9ca3af");
  });

  it("RF-099: a disabled button draws LOCKED_TEXT, the constant of grid-colors.ts", async () => {
    expect(LOCKED_TEXT).toBe("#9ca3af");
    expect(await disabledColour()).toBe(LOCKED_TEXT);
  });
});
