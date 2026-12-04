import { useEffect, useRef } from "react";
import type { ReactElement, ReactNode, RefObject } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
} from "react-native";
import type { ScrollViewInstance, StyleProp, ViewStyle } from "react-native";

interface FormScrollProps {
  readonly children: ReactNode;
  readonly contentStyle: StyleProp<ViewStyle>;
}

// Everything a form draws goes inside the scroll, so a short landscape viewport or an open keyboard
// never leaves a field, an error or «Guardar» out of reach. "handled" lets a tap on «Guardar» work
// while the keyboard is open.
//
// Room for the keyboard (F-01). On iOS the ScrollView adjusts its own insets, so the field being
// typed in stays above the keyboard wherever the screen sits. KeyboardAvoidingView is not used
// there: it guesses the overlap from its own position, which is wrong under a native header and
// inside a modal sheet, and with both the keyboard would be made room for twice.
//
// Android (F-A1) has no such prop and the window does not resize (the app is edge to edge). The
// KeyboardAvoidingView with "height" shrinks the visible area, but the field that was tapped was in
// view before the keyboard opened and nothing scrolled it again, so it stayed under the keyboard.
// So the form scrolls the focused field to just above the keyboard.
//
// The race (SMALL-20). keyboardDidShow fires while the form still has its full height: the form
// starts an animated scroll, and right after the KeyboardAvoidingView shrinks the form, and that
// layout change cancels the animation halfway. Whether it finished first was a matter of timing,
// so the fix only worked some of the time. (The first version of SMALL-20 blamed a scroll position
// gone stale after a fling; that was wrong, the cancelled animation was the cause.) Now the form
// remembers the keyboard's top while the keyboard is open, and scrolls again each time the
// ScrollView's layout changes: by then the form has its final height and nothing cancels it. If
// the field is already above the keyboard, nothing is hidden and nothing scrolls.
//
// How far to scroll is asked to the native views at that moment, not remembered from scroll events:
// - the field on the screen (measureInWindow) says how much of it the keyboard hides;
// - the field inside the scrollable content (measureLayout against the content view) and the top
//   of the ScrollView on the screen give the real scroll position: how far the content has moved
//   up is the field's place in the content minus its distance from the ScrollView's top.
const KEYBOARD_MARGIN = 16;

/** Scrolls `scroll` so the focused field ends just above a keyboard whose top is `keyboardTop`. */
function scrollFocusedFieldAbove(
  scroll: ScrollViewInstance,
  keyboardTop: number,
): void {
  const field = TextInput.State.currentlyFocusedInput();
  const content = scroll.getInnerViewRef();
  if (field == null || content == null) {
    return;
  }
  field.measureInWindow((_x, fieldTop, _width, height) => {
    const hidden = fieldTop + height + KEYBOARD_MARGIN - keyboardTop;
    if (hidden <= 0) {
      return;
    }
    field.measureLayout(content, (_left, fieldInContent) => {
      scroll.measureInWindow((_sx, scrollTop) => {
        const realOffset = fieldInContent - (fieldTop - scrollTop);
        scroll.scrollTo({ y: realOffset + hidden, animated: true });
      });
    });
  });
}

function useScrollToFocusedField(): {
  scrollRef: RefObject<ScrollViewInstance | null>;
  onLayout: () => void;
} {
  const scrollRef = useRef<ScrollViewInstance>(null);
  // The top of the open keyboard on the screen, or null while it is closed. Only Android sets it.
  const keyboardTop = useRef<number | null>(null);
  const scrollIfKeyboardOpen = (): void => {
    if (scrollRef.current != null && keyboardTop.current != null) {
      scrollFocusedFieldAbove(scrollRef.current, keyboardTop.current);
    }
  };
  useEffect(() => {
    if (Platform.OS !== "android") {
      return undefined;
    }
    const shown = Keyboard.addListener("keyboardDidShow", (event) => {
      keyboardTop.current = event.endCoordinates.screenY;
      if (scrollRef.current != null) {
        scrollFocusedFieldAbove(scrollRef.current, keyboardTop.current);
      }
    });
    const hidden = Keyboard.addListener("keyboardDidHide", () => {
      keyboardTop.current = null;
    });
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return { scrollRef, onLayout: scrollIfKeyboardOpen };
}

export function FormScroll({
  children,
  contentStyle,
}: FormScrollProps): ReactElement {
  const ios = Platform.OS === "ios";
  const { scrollRef, onLayout } = useScrollToFocusedField();
  return (
    <KeyboardAvoidingView
      testID="form-keyboard-avoiding"
      behavior={ios ? undefined : "height"}
      style={styles.avoiding}
    >
      <ScrollView
        ref={scrollRef}
        testID="form-scroll"
        onLayout={onLayout}
        automaticallyAdjustKeyboardInsets={ios}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={contentStyle}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({ avoiding: { flex: 1 } });
