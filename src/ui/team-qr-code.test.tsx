// T009: `TeamQrCode`, the drawing of a team's code (RF-113, RF-116, E-093). Props { text, size, label,
// onTooLarge }. It draws one `Svg` with a white `Rect` over all of it and one black `Path` of
// `qrPath(modules, 4)`, and when the text does not fit it draws nothing and calls `onTooLarge` once,
// from an effect. react-native-svg is replaced by the double of tests/support/svg-double.tsx, which
// keeps every prop the component wrote (the real native views drop `shapeRendering`): the real
// library is rendered in team-qr-code.native.test.tsx. `@/ui/team-qr-code` does not exist yet.
import { render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { Text } from "react-native";

import { qrModules, qrPath } from "@/ui/qr-matrix";
import { TeamQrCode } from "@/ui/team-qr-code";
import { paintedModules } from "../../tests/support/path-modules";
import { readModules } from "../../tests/support/qr-reading";
import {
  elementsNamed,
  type RenderedElement,
} from "../../tests/support/svg-double";
import {
  handBuiltText,
  teamOfBytes,
  USUAL_TEAM,
} from "../../tests/support/team-code-fixtures";

jest.mock("react-native-svg", () =>
  jest.requireActual("../../tests/support/svg-double"),
);

const TEXT = "Alevín A";
const LABEL = "Código QR del equipo Alevín A";
const WHITE = /^(#fff(fff)?|white)$/i;
const BLACK = /^(#000(000)?|black)$/i;

const tree = () => screen.toJSON() as RenderedElement | null;
const only = (name: string): RenderedElement => {
  const found = elementsNamed(tree(), name);
  expect(found).toHaveLength(1);
  return found[0] as RenderedElement;
};
const modulesOf = (text: string) => {
  const modules = qrModules(text);
  if (modules === null) throw new Error("not drawn");
  return modules;
};
const drawing = (): string => String(only("Path").props.d);
const code = (text = TEXT, size = 200, onTooLarge = jest.fn()) => (
  <TeamQrCode text={text} size={size} label={LABEL} onTooLarge={onTooLarge} />
);

describe("TeamQrCode: the drawing", () => {
  it("RF-113: draws one Svg with viewBox 0 0 (n + 8) (n + 8), size as width and height, role image and the label", async () => {
    await render(code(TEXT, 240));
    const side = modulesOf(TEXT).length + 8;
    expect(tree()?.type).toBe("Svg");
    expect(elementsNamed(tree(), "Svg")).toHaveLength(1);
    expect(only("Svg").props).toMatchObject({
      viewBox: `0 0 ${side} ${side}`,
      width: 240,
      height: 240,
      accessibilityRole: "image",
      accessibilityLabel: LABEL,
    });
  });

  it("RF-113: the Svg is one element for screen readers, found by its role and its label", async () => {
    await render(code());
    expect(only("Svg").props.accessible).toBe(true);
    expect(screen.getByRole("image", { name: LABEL })).toBe(
      screen.getByLabelText(LABEL),
    );
    expect(screen.getAllByRole("image")).toHaveLength(1);
  });

  it("RF-113: a white Rect covers the whole viewBox, under one black Path with crispEdges", async () => {
    await render(code());
    const side = modulesOf(TEXT).length + 8;
    expect(
      only("Svg").children.map((child) => (child as RenderedElement).type),
    ).toEqual(["Rect", "Path"]);
    const rect = only("Rect").props;
    expect(Number(rect.x ?? 0)).toBe(0);
    expect(Number(rect.y ?? 0)).toBe(0);
    expect(Number(rect.width)).toBe(side);
    expect(Number(rect.height)).toBe(side);
    expect(String(rect.fill)).toMatch(WHITE);
    const path = only("Path").props;
    expect(String(path.fill)).toMatch(BLACK);
    expect(path.shapeRendering).toBe("crispEdges");
  });

  it("RF-113: the Path is qrPath(modules, 4) of the text", async () => {
    await render(code());
    expect(drawing()).toBe(qrPath(modulesOf(TEXT), 4));
    expect(drawing()).not.toBe("");
  });

  it("RF-113 RF-114 E-067: painting the Path and reading the cells with jsQR gives the text of the usual team", async () => {
    const text = handBuiltText(USUAL_TEAM);
    await render(code(text));
    const side = modulesOf(text).length;
    const cells = paintedModules(drawing(), side + 8);
    const modules = cells
      .slice(4, side + 4)
      .map((row) => row.slice(4, side + 4));
    expect(readModules(modules)?.bytes).toEqual([...Buffer.from(text, "utf8")]);
    expect(readModules(modules)?.text).toBe(text);
  });

  it("RF-113: rendering calls onTooLarge never when the text fits", async () => {
    const onTooLarge = jest.fn();
    await render(code(TEXT, 200, onTooLarge));
    expect(onTooLarge).not.toHaveBeenCalled();
  });
});

describe("TeamQrCode: a text that does not fit", () => {
  const TOO_LARGE = handBuiltText(teamOfBytes(2332));

  it("RF-116 E-093: a text of 2,332 bytes draws nothing and calls onTooLarge once", async () => {
    const onTooLarge = jest.fn();
    await render(code(TOO_LARGE, 200, onTooLarge));
    expect(tree()).toBeNull();
    expect(screen.queryByRole("image")).toBeNull();
    expect(onTooLarge).toHaveBeenCalledTimes(1);
    expect(onTooLarge).toHaveBeenCalledWith();
  });

  it("RF-116 E-093: the text of 2,331 bytes, one fewer, is drawn and onTooLarge is not called", async () => {
    const onTooLarge = jest.fn();
    await render(code(handBuiltText(teamOfBytes(2331)), 200, onTooLarge));
    expect(elementsNamed(tree(), "Svg")).toHaveLength(1);
    expect(onTooLarge).not.toHaveBeenCalled();
  });

  it("RF-116: size 0 renders without error, and a text that fits is not too large", async () => {
    const onTooLarge = jest.fn();
    await render(code(TEXT, 0, onTooLarge));
    expect(onTooLarge).not.toHaveBeenCalled();
  });

  it("RF-116 E-093: a too large text with size 0 still calls onTooLarge once", async () => {
    const onTooLarge = jest.fn();
    await render(code(TOO_LARGE, 0, onTooLarge));
    expect(tree()).toBeNull();
    expect(onTooLarge).toHaveBeenCalledTimes(1);
  });

  it("RF-116 (rule 3): onTooLarge is called after the render: a parent that sets state in it logs no warning, and a new function for the same text is not called again", async () => {
    const errors = jest.spyOn(console, "error").mockImplementation(() => {});
    const calls = jest.fn();
    function Parent() {
      const [message, setMessage] = useState("not yet");
      return (
        <>
          <Text>{message}</Text>
          <TeamQrCode
            text={TOO_LARGE}
            size={200}
            label={LABEL}
            onTooLarge={() => {
              calls();
              setMessage("too large");
            }}
          />
        </>
      );
    }
    try {
      await render(<Parent />);
      expect(screen.getByText("too large")).toBeOnTheScreen();
      expect(errors).not.toHaveBeenCalled();
      expect(calls).toHaveBeenCalledTimes(1);
    } finally {
      errors.mockRestore();
    }
  });

  it("RF-116: re-rendering with the same too large text does not call onTooLarge again", async () => {
    const onTooLarge = jest.fn();
    const view = await render(code(TOO_LARGE, 200, onTooLarge));
    await view.rerender(code(TOO_LARGE, 200, onTooLarge));
    await view.rerender(code(TOO_LARGE, 300, onTooLarge));
    expect(onTooLarge).toHaveBeenCalledTimes(1);
    expect(tree()).toBeNull();
  });
});

describe("TeamQrCode: sequences", () => {
  it("RF-113: the same text with another size keeps the same d; another text has its own d", async () => {
    const view = await render(code(TEXT, 100));
    const first = drawing();
    await view.rerender(code(TEXT, 300));
    expect(drawing()).toBe(first);
    expect(only("Svg").props).toMatchObject({ width: 300, height: 300 });
    await view.rerender(code("Alevín B", 300));
    expect(drawing()).toBe(qrPath(modulesOf("Alevín B"), 4));
    expect(drawing()).not.toBe(first);
    await view.rerender(code(TEXT, 300));
    expect(drawing()).toBe(first);
  });

  it("RF-113: a bigger text changes the viewBox with it", async () => {
    const view = await render(code(TEXT));
    const small = String(only("Svg").props.viewBox);
    await view.rerender(code("x".repeat(500)));
    const side = modulesOf("x".repeat(500)).length + 8;
    expect(only("Svg").props.viewBox).toBe(`0 0 ${side} ${side}`);
    expect(only("Svg").props.viewBox).not.toBe(small);
  });

  it("RF-113 RF-116: a fitting text, then a too large one, then a fitting one again draws, draws nothing and draws again", async () => {
    const onTooLarge = jest.fn();
    const tooLarge = handBuiltText(teamOfBytes(2332));
    const view = await render(code(TEXT, 200, onTooLarge));
    const first = drawing();
    await view.rerender(code(tooLarge, 200, onTooLarge));
    expect(tree()).toBeNull();
    expect(onTooLarge).toHaveBeenCalledTimes(1);
    await view.rerender(code(TEXT, 200, onTooLarge));
    expect(drawing()).toBe(first);
    expect(onTooLarge).toHaveBeenCalledTimes(1);
    await view.rerender(code(tooLarge, 200, onTooLarge));
    expect(tree()).toBeNull();
    expect(onTooLarge).toHaveBeenCalledTimes(2);
  });

  it("RF-113 RF-116: a too large text first, then one that fits, draws it and does not call onTooLarge again", async () => {
    const onTooLarge = jest.fn();
    const view = await render(
      code(handBuiltText(teamOfBytes(2332)), 200, onTooLarge),
    );
    expect(tree()).toBeNull();
    await view.rerender(code(TEXT, 200, onTooLarge));
    expect(drawing()).toBe(qrPath(modulesOf(TEXT), 4));
    expect(onTooLarge).toHaveBeenCalledTimes(1);
  });
});
