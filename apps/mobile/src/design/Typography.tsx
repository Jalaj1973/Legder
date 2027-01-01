import {
  StyleSheet,
  Text as NativeText,
  TextInput as NativeInput,
  type TextProps,
  type TextInputProps,
  type TextStyle,
} from "react-native";
import type { ReactNode } from "react";
function face(
  style: TextStyle | undefined,
  value: ReactNode,
  sans = false,
): TextStyle {
  const size = style?.fontSize ?? 14;
  const hindi = /[\u0900-\u097f]/.test(
    Array.isArray(value) ? value.join("") : String(value ?? ""),
  );
  const weight = Number(style?.fontWeight) || 400;
  const amount = String(value ?? "").includes("₹");
  const display = !sans && !amount && size >= 23 && weight >= 600;
  const family = hindi
    ? weight >= 600
      ? "MuktaStrong"
      : "MuktaBody"
    : display
      ? "LedgerDisplay"
      : weight >= 700 && size >= 16
        ? "LedgerBold"
        : weight >= 600
          ? "LedgerMedium"
          : "LedgerBody";
  return {
    fontFamily: family,
    fontWeight: "normal",
    letterSpacing: hindi
      ? 0
      : display
        ? -size * 0.035
        : amount && size >= 24
          ? -size * 0.035
          : size >= 16
            ? -0.25
            : 0,
    ...(amount ? { fontVariant: ["tabular-nums"] } : {}),
    ...(hindi
      ? { lineHeight: Math.max(style?.lineHeight ?? 0, Math.ceil(size * 1.4)) }
      : {}),
  };
}
export function Text({
  style,
  children,
  sans,
  ...props
}: TextProps & { sans?: boolean }) {
  const flat = StyleSheet.flatten(style);
  return (
    <NativeText
      {...props}
      style={[
        style,
        face(flat, children, sans),
        sans ? { letterSpacing: 0 } : undefined,
      ]}
    >
      {children}
    </NativeText>
  );
}
export function TextInput({ style, ...props }: TextInputProps) {
  const flat = StyleSheet.flatten(style);
  return (
    <NativeInput
      {...props}
      style={[
        style,
        face(
          flat,
          props.keyboardType === "decimal-pad"
            ? "₹"
            : props.value || props.placeholder,
        ),
      ]}
    />
  );
}
export function Wordmark({
  size = 30,
  color = "white",
}: {
  size?: number;
  color?: string;
}) {
  return (
    <NativeText
      numberOfLines={1}
      style={{
        fontFamily: "LedgerDisplay",
        color,
        fontSize: size,
        lineHeight: Math.ceil(size * 1.2),
        letterSpacing: -size * 0.06,
      }}
    >
      Ledger
    </NativeText>
  );
}
