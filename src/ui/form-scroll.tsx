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
// Once the keyboard has shown, the form scrolls the focused field to just above it.
//
// How far to scroll (SMALL-20). F-A1 added what the keyboard hides to the scroll position the form
// remembered from its onScroll events. After a fling (a fast swipe that keeps moving after the
// finger lifts) those events did not bring the final position, so the remembered one was stale and
// the form jumped near the top. Now the form asks the native views at that moment instead:
// - the field on the screen (measureInWindow) says how much of it the keyboard hides;
// - the field inside the scrollable content (measureLayout against the content view) and the top
//   of the ScrollView on the screen give the real scroll position: how far the content has moved
//   up is the field's place in the content minus its distance from the ScrollView's top.
const KEYBOARD_MARGIN = 16;

function useScrollToFocusedField(): RefObject<ScrollViewInstance | null> {
  const scrollRef = useRef<ScrollViewInstance>(null);
  useEffect(() => {
    if (Platform.OS !== "android") {
      return undefined;
    }
    const subscription = Keyboard.addListener("keyboardDidShow", (event) => {
      const field = TextInput.State.currentlyFocusedInput();
      const scroll = scrollRef.current;
      const content = scroll?.getInnerViewRef();
      if (field == null || scroll == null || content == null) {
        return;
      }
      field.measureInWindow((_x, fieldTop, _width, height) => {
        const hidden =
          fieldTop + height + KEYBOARD_MARGIN - event.endCoordinates.screenY;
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
    });
    return () => {
      subscription.remove();
    };
  }, []);
  return scrollRef;
}

export function FormScroll({
  children,
  contentStyle,
}: FormScrollProps): ReactElement {
  const ios = Platform.OS === "ios";
  const scrollRef = useScrollToFocusedField();
  return (
    <KeyboardAvoidingView
      testID="form-keyboard-avoiding"
      behavior={ios ? undefined : "height"}
      style={styles.avoiding}
    >
      <ScrollView
        ref={scrollRef}
        testID="form-scroll"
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
