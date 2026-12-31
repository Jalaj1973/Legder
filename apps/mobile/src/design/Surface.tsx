import { createContext } from "react";
import { StyleSheet } from "react-native";
import { space } from "./grid";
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
    color: "#251b30",
    letterSpacing: -0.8,
  },
  hint: { fontSize: 15, lineHeight: 24, color: "#705e6c" },
  input: {
    backgroundColor: "#fff8f6",
    borderWidth: 1,
    borderColor: "#f1dfde",
    minHeight: 56,
    borderRadius: 16,
    padding: space.sm,
    color: "#251b30",
    fontSize: 16,
  },
  action: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#bb315c",
    minHeight: space.action,
    borderRadius: 32,
    paddingHorizontal: space.sm,
  },
});
