import { midnight } from "./midnight";
import Svg, { Rect, Path } from "react-native-svg";
export function Mark({
  size = 40,
  dark = false,
}: {
  dark?: boolean;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Rect
        width={48}
        height={48}
        rx={16}
        fill={dark ? midnight.sand : "#bdcfcb"}
      />
      <Path
        fill={dark ? midnight.background : "#253b40"}
        d="M14 10h8v19h15l-4 8H14zM26 10h8v7h-8zM26 20h8v6h-8z"
      />
    </Svg>
  );
}
