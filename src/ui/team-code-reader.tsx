import { PermissionStatus } from "expo";
import {
  type BarcodeScanningResult,
  CameraView,
  useCameraPermissions,
} from "expo-camera";
import {
  type ReactElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import {
  AppState,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

// Loaded here as well as in the root layout: the reader must read right when it is drawn alone.
import "@/i18n";

interface TeamCodeReaderProps {
  readonly reading: boolean;
  readonly onCodeRead: (text: string) => void;
}

// A permission or a settings call that fails leaves the reader as it is, with nothing to log.
const ignore = (): void => undefined;

/**
 * The camera permission: asked once if it was never asked (RF-119), and read again each time the app
 * comes back, because the coach can change it in the device settings.
 */
function useReaderPermission() {
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const asked = useRef(false);
  const status = permission?.status;

  useEffect(() => {
    if (status !== PermissionStatus.UNDETERMINED || asked.current) return;
    asked.current = true;
    requestPermission().catch(ignore);
  }, [status, requestPermission]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") getPermission().catch(ignore);
    });
    return () => subscription.remove();
  }, [getPermission]);

  return status;
}

/**
 * The camera's handler. A frame already on its way can arrive after reading stops or after the
 * reader is gone, so the callback is only kept while it may be called.
 */
function useCodeDelivery({ reading, onCodeRead }: TeamCodeReaderProps) {
  const receiver = useRef<((text: string) => void) | null>(null);
  useLayoutEffect(() => {
    receiver.current = reading ? onCodeRead : null;
    return () => {
      receiver.current = null;
    };
  }, [reading, onCodeRead]);
  return useCallback((result: BarcodeScanningResult) => {
    receiver.current?.(result.data);
  }, []);
}

function PermissionDenied(): ReactElement {
  const { t } = useTranslation();
  return (
    <View style={styles.notice}>
      <Text style={styles.message}>{t("import.cameraDenied")}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => Linking.openSettings().catch(ignore)}
        style={styles.button}
      >
        <Text style={styles.label}>{t("import.openSettings")}</Text>
      </Pressable>
    </View>
  );
}

/**
 * The camera that reads a team's code (RF-118). While `reading` is false the preview stays and no
 * code is handed over.
 */
export function TeamCodeReader(props: TeamCodeReaderProps): ReactElement {
  const { t } = useTranslation();
  const status = useReaderPermission();
  const deliver = useCodeDelivery(props);
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <View style={styles.notice}>
        <Text style={styles.message}>{t("import.cameraUnavailable")}</Text>
      </View>
    );
  }
  if (status === PermissionStatus.DENIED) return <PermissionDenied />;
  // Not known yet, or the system's question is open.
  if (status !== PermissionStatus.GRANTED) return <View style={styles.fill} />;

  const hint = t("import.hint");
  return (
    <View style={styles.fill}>
      <CameraView
        accessible
        accessibilityLabel={hint}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        onBarcodeScanned={props.reading ? deliver : undefined}
        onMountError={() => setFailed(true)}
        style={styles.fill}
      />
      {/* Beside the camera, not inside it: CameraView does not support children. */}
      <Text style={styles.hint}>{hint}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  notice: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 16,
  },
  message: { fontSize: 16, textAlign: "center" },
  button: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 24,
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "#1f6feb",
  },
  label: { fontSize: 16, color: "#ffffff", textAlign: "center" },
  // Over the preview, at the top, clear of the home indicator.
  hint: {
    position: "absolute",
    top: 16,
    left: 16,
    right: 16,
    padding: 12,
    borderRadius: 8,
    overflow: "hidden",
    fontSize: 16,
    textAlign: "center",
    color: "#ffffff",
    backgroundColor: "rgba(0, 0, 0, 0.7)",
  },
});
