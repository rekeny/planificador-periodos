import { type ReactElement, useEffect, useMemo, useRef } from "react";
import { Path, Rect, Svg } from "react-native-svg";

import { qrModules, qrPath } from "@/ui/qr-matrix";

/** Light modules around the code that scanners need (ISO/IEC 18004). */
const QUIET_ZONE = 4;

// Sharp edges between modules. The types of react-native-svg 15 do not list this prop, but the
// library passes it on, so it goes in as a spread (a prop the types miss, not a cast).
const CRISP = { shapeRendering: "crispEdges" };

interface TeamQrCodeProps {
  readonly text: string;
  readonly size: number;
  readonly label: string;
  readonly onTooLarge: () => void;
}

// The drawing of a team's code: one white square under one black path (RF-113). When the text does
// not fit it draws nothing and tells the parent once, from an effect (RF-116).
export function TeamQrCode({
  text,
  size,
  label,
  onTooLarge,
}: TeamQrCodeProps): ReactElement | null {
  const modules = useMemo(() => qrModules(text), [text]);
  const tooLarge = modules === null;
  const callback = useRef(onTooLarge);
  useEffect(() => {
    callback.current = onTooLarge;
  }, [onTooLarge]);
  useEffect(() => {
    if (tooLarge) callback.current();
  }, [tooLarge, text]);

  if (modules === null) return null;
  const side = modules.length + 2 * QUIET_ZONE;
  return (
    <Svg
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      width={size}
      height={size}
      viewBox={`0 0 ${side} ${side}`}
    >
      <Rect x={0} y={0} width={side} height={side} fill="#ffffff" />
      <Path d={qrPath(modules, QUIET_ZONE)} fill="#000000" {...CRISP} />
    </Svg>
  );
}
