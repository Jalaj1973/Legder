import { Text } from "../design/Typography";

import { View, Pressable, StyleSheet } from "react-native";
import Svg, {
  Defs,
  LinearGradient,
  Stop,
  Rect,
  Path,
  Circle,
} from "react-native-svg";
import { dateKey, money, spending, sum, type Item } from "./model";
import { space } from "../design/grid";

export function Sunset({ dark }: { dark: boolean }) {
  const palette = dark
    ? ["#63153f", "#672942", "#412132", "#211925", "#171422"]
    : ["#c63e6f", "#e96a61", "#ffa95e", "#ffe1a8", "#fff9f0"];
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="sunset" x1="0%" y1="0%" x2="0%" y2="100%">
            {palette.map((c, i) => (
              <Stop
                key={c}
                offset={["0%", "22%", "43%", "69%", "100%"][i]!}
                stopColor={c}
              />
            ))}
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#sunset)" />
      </Svg>
    </View>
  );
}

type Props = { rows: Item[]; hi: boolean; dark: boolean; hidden: boolean };
function series(rows: Item[], hi: boolean, period: number) {
  const now = new Date();
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    if (period === 0) d.setDate(now.getDate() - 6 + i);
    if (period === 1) d.setDate(now.getDate() - (6 - i) * 7);
    if (period === 2) d.setMonth(now.getMonth() - 6 + i, 1);
    const end = new Date(d);
    if (period === 1) d.setDate(d.getDate() - 6);
    if (period === 2) end.setMonth(end.getMonth() + 1, 0);
    const lo = dateKey(d),
      high = dateKey(end);
    const label = d.toLocaleDateString(
      hi ? "hi-IN" : "en-IN",
      period === 0
        ? { weekday: "short" }
        : period === 1
          ? { day: "numeric", month: "numeric" }
          : { month: "short" },
    );
    return {
      label,
      amount: sum(
        rows.filter((r) => spending(r) && r.date >= lo && r.date <= high),
      ),
      date: d.toLocaleDateString(hi ? "hi-IN" : "en-IN", {
        day: "numeric",
        month: "short",
      }),
    };
  });
}
export function WeekLine({
  rows,
  hi,
  hidden,
  point,
  select,
}: Props & { point: number | null; select: (n: number | null) => void }) {
  const data = series(rows, hi, 0);
  const i = point ?? 6;
  const peak = Math.max(1, ...data.map((r) => r.amount));
  const y = (idx: number) => 84 - (64 * data[idx]!.amount) / peak;
  const path = data
    .map((_, j) => (j ? "L" : "M") + (j * 50 + 25) + " " + y(j))
    .join(" ");
  return (
    <View style={{ gap: space.xs }}>
      <View style={{ paddingHorizontal: space.md, gap: space.xs }}>
        <Text style={{ color: "white", fontSize: 15, fontWeight: "600" }}>
          {point === null
            ? hi
              ? "पिछले 7 दिन"
              : "Spent in the last 7 days"
            : data[i]!.date + " · " + (hi ? "खर्च" : "Spending")}
        </Text>
        <Text
          style={{
            color: "white",
            fontSize: 32,
            fontWeight: "700",
            letterSpacing: -1,
          }}
        >
          {hidden
            ? "••••"
            : money(point === null ? sum(data) : data[i]!.amount)}
        </Text>
      </View>
      <View style={{ height: 128 }}>
        <Svg
          width="100%"
          height={104}
          viewBox="0 0 350 104"
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id="chartfill" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="white" stopOpacity={0.34} />
              <Stop offset="100%" stopColor="white" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect
            x={i * 50 + 8}
            y={4}
            width={34}
            height={100}
            rx={16}
            fill="url(#chartfill)"
          />
          <Path d={path + " L325 104 L25 104 Z"} fill="url(#chartfill)" />
          <Path
            d={path}
            stroke="white"
            strokeWidth={4}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <Circle
            cx={i * 50 + 25}
            cy={y(i)}
            r={11}
            fill="white"
            opacity={0.25}
          />
          <Circle cx={i * 50 + 25} cy={y(i)} r={6} fill="white" />
        </Svg>
        <View style={[StyleSheet.absoluteFill, { flexDirection: "row" }]}>
          {data.map((d, j) => (
            <Pressable
              key={j}
              accessibilityRole="button"
              accessibilityLabel={d.date}
              accessibilityState={{ selected: point === j }}
              style={{
                flex: 1,
                justifyContent: "flex-end",
                alignItems: "center",
              }}
              onPress={() => select(j === point ? null : j)}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "700",
                  color: "white",
                  textShadowColor: "#81323080",
                  textShadowRadius: 3,
                }}
              >
                {d.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}
export function SpendingBars({
  rows,
  hi,
  dark,
  hidden,
  period,
  set,
}: Props & { period: number; set: (n: number) => void }) {
  const data = series(rows, hi, period);
  const peak = Math.max(1, ...data.map((x) => x.amount));
  const ink = dark ? "#fff" : "#211c35";
  return (
    <View style={{ gap: space.md }}>
      <View
        style={{
          borderRadius: 32,
          borderWidth: 1,
          borderColor: "#ffffff77",
          flexDirection: "row",
        }}
      >
        {(hi ? ["दिन", "हफ़्ता", "महीना"] : ["Day", "Week", "Month"]).map(
          (v, i) => (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityState={{ selected: period === i }}
              onPress={() => set(i)}
              style={{
                backgroundColor: period === i ? "white" : "transparent",
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                height: 48,
                borderRadius: 32,
              }}
            >
              <Text
                style={{
                  color: period === i ? "#bc365f" : "white",
                  fontWeight: "700",
                  fontSize: 16,
                }}
              >
                {v}
              </Text>
            </Pressable>
          ),
        )}
      </View>
      <View
        style={{
          borderRadius: 32,
          backgroundColor: dark ? "#252033" : "white",
          padding: space.md,
          gap: space.xs,
        }}
      >
        <Text style={{ fontSize: 14, color: dark ? "#eadce8" : "#706a79" }}>
          {
            (hi
              ? ["पिछले 7 दिन", "पिछले 7 हफ़्ते", "पिछले 7 महीने"]
              : ["Last 7 days", "Last 7 weeks", "Last 7 months"])[period]
          }
        </Text>
        <Text
          style={{
            color: ink,
            fontWeight: "700",
            fontSize: 32,
            letterSpacing: -1,
          }}
        >
          {hidden ? "••••" : money(sum(data))}
        </Text>
        <View style={{ flexDirection: "row", paddingTop: space.sm }}>
          {data.map((v, i) => {
            const c = ["#d34774", "#691f75", "#ff9756", "#efbf35"][i % 4]!;
            return (
              <View
                key={i}
                accessibilityLabel={v.label + " " + money(v.amount)}
                style={{ flex: 1, gap: space.xs, alignItems: "center" }}
              >
                <View
                  style={{
                    height: 104,
                    width: 8,
                    backgroundColor: c + "14",
                    borderRadius: 8,
                    justifyContent: "flex-end",
                  }}
                >
                  <View
                    style={{
                      backgroundColor: c,
                      borderRadius: 8,
                      height: (104 * v.amount) / peak,
                    }}
                  />
                </View>
                <Text style={{ fontSize: 11, color: ink }}>{v.label}</Text>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}
