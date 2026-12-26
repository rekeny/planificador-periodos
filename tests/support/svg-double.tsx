// Stand-in for the three components of react-native-svg that the app uses (T009). It holds no test
// calls. Each one renders a plain element named after it with exactly the props it was given: the
// real native views drop props such as `shapeRendering` before the test can see them, and this
// way a test reads what `TeamQrCode` wrote. A test file puts it in place with
// `jest.mock("react-native-svg", () => jest.requireActual("<path>/svg-double"))`.
import { createElement, type ReactElement, type ReactNode } from "react";

type Props = Record<string, unknown> & { children?: ReactNode };

/** What `screen.toJSON()` returns: a host element with its props and children. */
export interface RenderedElement {
  type: string;
  props: Record<string, unknown>;
  children: (RenderedElement | string)[];
}

function standIn(name: string): {
  (props: Props): ReactElement;
  displayName: string;
} {
  const component = ({ children, ...props }: Props): ReactElement =>
    createElement(name, props, children);
  component.displayName = name;
  return component;
}

export const Svg = standIn("Svg");
export const Path = standIn("Path");
export const Rect = standIn("Rect");

/** Every element of the rendered tree named `name`, in tree order. */
export function elementsNamed(
  tree: RenderedElement | RenderedElement[] | null,
  name: string,
): RenderedElement[] {
  if (tree === null) return [];
  const nodes = Array.isArray(tree) ? tree : [tree];
  return nodes.flatMap((node) => [
    ...(node.type === name ? [node] : []),
    ...elementsNamed(
      node.children.filter(
        (child): child is RenderedElement => typeof child !== "string",
      ),
      name,
    ),
  ]);
}
