import Svg, { Path, Circle, Rect, G, Ellipse } from "react-native-svg";
export function WalletArt() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 360 245">
      <Ellipse cx="180" cy="215" rx="113" ry="11" fill="#fba574" />
      <G
        stroke="#541934"
        strokeWidth={3}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <Path
          fill="#8d2445"
          d="M77 105Q72 88 94 81L242 45Q256 42 261 59L281 162L93 196Z"
        />
        <G rotation={-18} origin="165,100">
          <Rect x={121} y={20} width={89} height={149} rx={5} fill="#9fe7b9" />
          <Rect
            x={130}
            y={29}
            width={71}
            height={130}
            rx={10}
            fill="none"
            strokeWidth={1.6}
          />
          <Circle cx={165} cy={76} r={21} fill="#ddffcd" />
          <Path d="M156 65h18m-18 6h18m-12-6q17 11-5 12l13 12" fill="none" />
        </G>
        <G rotation={18} origin="205,100">
          <Rect x={175} y={39} width={83} height={125} rx={8} fill="#ffad88" />
          <Path d="M189 54h24m-24 10h14" />
        </G>
        <G rotation={-7} origin="180,150">
          <Rect
            x={81}
            y={100}
            width={195}
            height={111}
            rx={20}
            fill="#601638"
          />
          <Rect x={76} y={94} width={195} height={111} rx={18} fill="#e64b73" />
          <Rect
            x={85}
            y={103}
            width={177}
            height={93}
            rx={12}
            fill="none"
            stroke="#ffbfbc"
            strokeWidth={1.6}
            strokeDasharray="4 5"
          />
          <Path
            d="M271 128h-35a21 21 0 0 0 0 42h35q10 0 10-10v-22q0-10-10-10Z"
            fill="#ffd2a6"
          />
          <Circle cx={238} cy={149} r={7} fill="#ffce54" />
          <Path
            d="M117 139v6m32-6v6m-23 8q7 9 14 0"
            strokeWidth={4}
            fill="none"
          />
        </G>
        <G rotation={14} origin="94,192">
          <Circle cx={99} cy={193} r={32} fill="#e99935" />
          <Circle cx={93} cy={193} r={32} fill="#ffdc61" />
          <Circle
            cx={93}
            cy={193}
            r={25}
            fill="none"
            stroke="#db9131"
            strokeWidth={2}
          />
          <Path
            d="M83 180h20m-20 7h20m-13-7q18 13-6 14l15 14"
            fill="none"
            strokeWidth={4}
          />
        </G>
        <Path
          fill="#ffdb57"
          d="M66 31q2 20 18 22-16 2-18 22-3-20-19-22 16-2 19-22ZM304 80q2 13 13 15-11 2-13 15-2-13-13-15 11-2 13-15Z"
        />
        <Path
          d="M38 124l13 5m-12 17 11-4M283 31l10-14m0 26 15-6"
          stroke="#e64b73"
          strokeWidth={4}
        />
      </G>
    </Svg>
  );
}
