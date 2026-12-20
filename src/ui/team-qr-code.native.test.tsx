// T009: `TeamQrCode` with the real react-native-svg of the Jest environment (RF-113, RF-116). The
// native views keep the size, the label, the viewBox (as vbWidth and vbHeight), the fill colours and
// the path; they drop `shapeRendering`, which team-qr-code.test.tsx reads with a double. This file
// proves that the real library renders what the component writes: one Svg view, one Rect and one
// Path, and that the path painted by it is the code that was asked for.
// `@/ui/team-qr-code` does not exist yet (missing module).
import { render, screen } from "@testing-library/react-native";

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

const LABEL = "Código QR del equipo Alevín A";
const WHITE = 0xffffffff;
const BLACK = 0xff000000;

const tree = () => screen.toJSON() as RenderedElement | null;
const only = (name: string): RenderedElement => {
  const found = elementsNamed(tree(), name);
  expect(found).toHaveLength(1);
  return found[0] as RenderedElement;
};
const fillOf = (element: RenderedElement): unknown =>
  (element.props.fill as { payload?: unknown } | undefined)?.payload;

describe("TeamQrCode with react-native-svg", () => {
  it("RF-113: draws one native Svg view of the given size and label, a white Rect over all of it and one black Path", async () => {
    const text = handBuiltText(USUAL_TEAM);
    const modules = qrModules(text);
    if (modules === null) throw new Error("not drawn");
    const side = modules.length + 8;
    await render(
      <TeamQrCode
        text={text}
        size={300}
        label={LABEL}
        onTooLarge={jest.fn()}
      />,
    );
    expect(screen.getByLabelText(LABEL)).toBeOnTheScreen();
    const svg = only("RNSVGSvgView");
    expect(svg.props).toMatchObject({
      width: 300,
      height: 300,
      accessibilityRole: "image",
      accessibilityLabel: LABEL,
      minX: 0,
      minY: 0,
      vbWidth: side,
      vbHeight: side,
    });
    expect(only("RNSVGRect").props).toMatchObject({
      width: side,
      height: side,
    });
    expect(fillOf(only("RNSVGRect"))).toBe(WHITE);
    expect(fillOf(only("RNSVGPath"))).toBe(BLACK);
    expect(only("RNSVGPath").props.d).toBe(qrPath(modules, 4));
  });

  it("RF-113 RF-114 E-067: the path of the native view, painted, is read back by jsQR as the text of the usual team", async () => {
    const text = handBuiltText(USUAL_TEAM);
    await render(
      <TeamQrCode
        text={text}
        size={300}
        label={LABEL}
        onTooLarge={jest.fn()}
      />,
    );
    const side = (only("RNSVGSvgView").props.vbWidth as number) - 8;
    const cells = paintedModules(String(only("RNSVGPath").props.d), side + 8);
    const modules = cells
      .slice(4, side + 4)
      .map((row) => row.slice(4, side + 4));
    expect(readModules(modules)?.bytes).toEqual([...Buffer.from(text, "utf8")]);
  });

  it("RF-116 E-093: a text of 2,332 bytes draws no native view and calls onTooLarge once", async () => {
    const onTooLarge = jest.fn();
    await render(
      <TeamQrCode
        text={handBuiltText(teamOfBytes(2332))}
        size={300}
        label={LABEL}
        onTooLarge={onTooLarge}
      />,
    );
    expect(tree()).toBeNull();
    expect(onTooLarge).toHaveBeenCalledTimes(1);
  });

  it("RF-116: size 0 renders without error and is not a too large code", async () => {
    const onTooLarge = jest.fn();
    await render(
      <TeamQrCode
        text="Alevín A"
        size={0}
        label={LABEL}
        onTooLarge={onTooLarge}
      />,
    );
    expect(onTooLarge).not.toHaveBeenCalled();
  });
});
