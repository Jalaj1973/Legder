import { StyleSheet, View } from "react-native";
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

export function BalanceArt({ dark }: { dark: boolean }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="mist" x1="0%" y1="0%" x2="100%" y2="80%">
            <Stop offset="0" stopColor={dark ? "#e0c2a5" : "#b6d1c9"} />
            <Stop offset=".55" stopColor={dark ? "#bdc0c8" : "#e0ece9"} />
            <Stop offset="1" stopColor={dark ? "#8698b6" : "#a0bbc4"} />
          </LinearGradient>
          <RadialGradient id="glow" cx="86%" cy="4%" rx="48%" ry="92%">
            <Stop offset="0" stopColor={dark ? "#ffdfbf" : "#fff8d7"} />
            <Stop
              offset="1"
              stopColor={dark ? "#ffdfbf" : "#fff8d7"}
              stopOpacity={0}
            />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#mist)" />
        <Rect width="100%" height="100%" fill="url(#glow)" />
      </Svg>
    </View>
  );
}
