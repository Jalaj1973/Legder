import { useEffect, useRef, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  type ViewStyle,
} from "react-native";
export function Reveal({
  children,
  style,
  delay = 0,
}: {
  children: ReactNode;
  style?: ViewStyle;
  delay?: number;
}) {
  const progress = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let active = true;
    const run = (reduce: boolean) => {
      if (!active || reduce) return;
      progress.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration: 340,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== "web",
      }).start();
    };
    if (Platform.OS === "web")
      run(
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true,
      );
    else AccessibilityInfo.isReduceMotionEnabled().then(run);
    return () => {
      active = false;
      progress.stopAnimation();
    };
  }, [progress, delay]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress.interpolate({
            inputRange: [0, 1],
            outputRange: [0.55, 1],
          }),
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [12, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
