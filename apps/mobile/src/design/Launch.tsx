import { useContext } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  useColorScheme,
} from "react-native";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { Mark } from "./Mark";
import { Wordmark, Text } from "./Typography";
import { PreviewDark, PreviewStart } from "./Surface";
import { midnight } from "./midnight";
import { Reveal } from "./Motion";

export function Launch({
  onPreview,
  markOnly = false,
}: {
  onPreview?: () => void;
  markOnly?: boolean;
}) {
  const system = useColorScheme();
  const preview = useContext(PreviewStart);
  const previewDark = useContext(PreviewDark);
  const dark = preview ? previewDark : system === "dark";
  const ink = dark ? midnight.ink : "#203238";
  const accent = dark ? midnight.sand : "#365f61";
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: dark ? midnight.background : "#f5f8f7",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 400 840"
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id="sky" x1="0%" y1="0%" x2="45%" y2="100%">
              <Stop offset="0" stopColor={dark ? "#383e54" : "#dcebe7"} />
              <Stop offset=".5" stopColor={dark ? "#202331" : "#f7f9f8"} />
              <Stop offset="1" stopColor={dark ? "#303748" : "#c6dbd9"} />
            </LinearGradient>
          </Defs>
          <Rect width={400} height={840} fill="url(#sky)" />
          {Array.from({ length: 26 }, (_, i) => (
            <Path
              key={i}
              d={`M -10 ${610 + 6 * i} C 120 ${572 + 12 * i} 244 ${856 - 9 * i} 410 ${588 + 7 * i}`}
              stroke={accent}
              strokeOpacity={0.22}
              strokeWidth={0.85}
              fill="none"
            />
          ))}
          <Path
            d="M0 754 Q110 665 230 723 T440 698 V840 H0Z"
            fill={accent}
            opacity={0.07}
          />
        </Svg>
      </View>
      <Reveal style={{ alignItems: "center", gap: 16, paddingBottom: 80 }}>
        <Mark dark={dark} size={80} />
        {!markOnly && <Wordmark size={48} color={ink} />}
      </Reveal>
      <View style={{ position: "absolute", top: "60%" }}>
        {onPreview ? (
          <Pressable
            accessibilityRole="button"
            onPress={onPreview}
            style={{ padding: 16 }}
          >
            <Text style={{ color: accent, fontWeight: "600", fontSize: 15 }}>
              Start preview →
            </Text>
          </Pressable>
        ) : (
          <ActivityIndicator
            accessibilityLabel="Loading Ledger"
            size="small"
            color={accent}
          />
        )}
      </View>
    </View>
  );
}
