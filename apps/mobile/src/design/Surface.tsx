import { createContext } from "react";
import { StyleSheet } from "react-native";
import { space } from "./grid";
export const PreviewDark = createContext(false);
export const PreviewStart = createContext<string | null>(null);
export const surface = StyleSheet.create({
  sheet: {
    backgroundColor: "white",
    borderRadius: 32,
    padding: space.md,
    gap: space.sm,
  },
  heading: {
    fontSize: 28,
    lineHeight: 32,
    fontWeight: "700",
    color: "#142d27",
    letterSpacing: -0.8,
  },
  hint: { fontSize: 15, lineHeight: 24, color: "#5c706a" },
  input: {
    backgroundColor: "#f4f7f5",
    borderWidth: 1,
    borderColor: "#e5ebe7",
    minHeight: 56,
    borderRadius: 16,
    padding: space.sm,
    color: "#142d27",
    fontSize: 16,
  },
  action: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#365f61",
    minHeight: space.action,
    borderRadius: 32,
    paddingHorizontal: space.sm,
  },
});
