import { Image, Platform } from "react-native";
export function Mark({ size = 40 }: { size?: number }) {
  return (
    <Image
      source={
        Platform.OS === "web"
          ? { uri: require("../../assets/mark.png") }
          : require("../../assets/mark.png")
      }
      style={{ width: size, height: size, borderRadius: size * 0.29 }}
    />
  );
}
