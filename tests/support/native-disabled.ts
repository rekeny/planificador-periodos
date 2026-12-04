// F-M-03 of spec 002 (RF-103, RF-105). This file holds no test calls. On Android React Native turns
// `accessibilityState.disabled` (and `aria-disabled`, and the `disabled` prop of a Pressable, which
// ends up in the same state) into `view.setEnabled(false)`, and a disabled view is never a touch
// target: a press on it never reaches the handler, so the hint of a blocked control never shows. A
// blocked control of the locked screen is greyed (by colour) but must carry none of the three.

/** Whether the element, as React Native hands it to the platform, asks to be a disabled view. */
export function nativeDisabled(node: { readonly props: unknown }): boolean {
  const props = node.props as Record<string, unknown>;
  const state = props.accessibilityState as { disabled?: unknown } | undefined;
  return (
    state?.disabled === true ||
    props["aria-disabled"] === true ||
    props.disabled === true
  );
}
