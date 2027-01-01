import { midnight } from "../design/midnight";
import { Reveal } from "../design/Motion";
import { Text } from "../design/Typography";

import { View, Pressable, StyleSheet } from "react-native";
import Svg, { Defs, LinearGradient, Stop, Rect, Path } from "react-native-svg";
import { dateKey, money, spending, sum, type Item } from "./model";
import { space } from "../design/grid";

export function ThemeBackdrop({ dark }: { dark: boolean }) {
  const palette = dark
    ? [
        "#393f53",
        "#303648",
        "#252a3b",
        midnight.background,
        midnight.background,
      ]
    : ["#30434a", "#43555b", "#89a5a2", "#dfe9e8", "#f6f8f8"];
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="ledgerBackdrop" x1="0%" y1="0%" x2="0%" y2="100%">
            {palette.map((c, i) => (
              <Stop
                key={i}
                offset={["0%", "22%", "43%", "69%", "100%"][i]!}
                stopColor={c}
              />
            ))}
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#ledgerBackdrop)" />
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
  dark,
  point,
  select,
  period,
  set,
}: Props & {
  point: number | null;
  select: (n: number | null) => void;
  period: number;
  set: (n: number) => void;
}) {
  const data = series(rows, hi, period);
  const i = point ?? 6,
    peak = Math.max(1, ...data.map((d) => d.amount));
  const y = (j: number) => (hidden ? 84 : 84 - (68 * data[j]!.amount) / peak);
  const path = data
    .map((_, j) =>
      j === 0
        ? "M25 " + y(0)
        : `C ${50 * j} ${y(j - 1)} ${50 * j} ${y(j)} ${50 * j + 25} ${y(j)}`,
    )
    .join(" ");
  const ink = dark ? midnight.ink : "#203238",
    sub = dark ? midnight.muted : "#52676a",
    curve = dark ? midnight.sand : "#537977";
  const ranges = hi ? ["दिन", "सप्ताह", "माह"] : ["Day", "Week", "Month"];
  const totals = hi
    ? ["पिछले 7 दिन", "पिछले 7 सप्ताह", "पिछले 7 महीने"]
    : ["Last 7 days", "Last 7 weeks", "Last 7 months"];
  return (
    <View style={{ gap: space.sm }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <Text style={{ fontWeight: "700", fontSize: 18, color: ink }}>
          {hi ? "खर्च" : "Spending"}
        </Text>
        <View
          style={{
            flexDirection: "row",
            borderRadius: 24,
            backgroundColor: dark ? midnight.raised : "#e2e9e9",
            padding: 4,
          }}
        >
          {ranges.map((r, j) => (
            <Pressable
              key={r}
              accessibilityRole="button"
              accessibilityState={{ selected: period === j }}
              onPress={() => set(j)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 7,
                borderRadius: 18,
                backgroundColor:
                  j === period
                    ? dark
                      ? midnight.sand
                      : "#bdcfcb"
                    : "transparent",
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  color: j === period ? "#203238" : sub,
                  fontWeight: "600",
                }}
              >
                {r}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <Reveal
        key={period + ":" + point}
        style={{
          flexDirection: "row",
          gap: 8,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <Text
          style={{
            fontSize: 26,
            fontWeight: "700",
            letterSpacing: -0.8,
            color: ink,
          }}
        >
          {hidden
            ? "••••"
            : money(point === null ? sum(data) : data[i]!.amount)}
        </Text>
        <Text style={{ fontSize: 13, color: sub }}>
          {point === null
            ? totals[period]
            : period === 2
              ? data[i]!.label
              : period === 1
                ? (hi ? "सप्ताह · " : "Week of ") + data[i]!.date
                : data[i]!.date}
        </Text>
      </Reveal>
      <Reveal
        key={period}
        style={{
          height: 120,
          width: "100%",
          maxWidth: 336,
          alignSelf: "center",
        }}
      >
        <Svg
          width="100%"
          height={96}
          viewBox="0 0 350 96"
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id="chartfill" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={curve} stopOpacity={0.27} />
              <Stop offset="100%" stopColor={curve} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {[16, 50, 84].map((n) => (
            <Path
              key={n}
              d={"M 0 " + n + " H350"}
              stroke={sub}
              strokeOpacity={0.19}
              strokeDasharray="3 5"
            />
          ))}
          <Path d={path + " L325 96 L25 96 Z"} fill="url(#chartfill)" />
          <Path
            d={path}
            stroke={curve}
            strokeWidth={3}
            fill="none"
            strokeLinecap="round"
          />
          <Path
            d={`M ${i * 50 + 25} ${y(i)} V96`}
            stroke={curve}
            strokeDasharray="3 3"
          />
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
                alignItems: "center",
                justifyContent: "flex-end",
              }}
              onPress={() => select(point === j ? null : j)}
            >
              {i === j && (
                <View
                  pointerEvents="none"
                  style={{
                    position: "absolute",
                    top: y(i) - 10,
                    width: 20,
                    height: 20,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <View
                    style={{
                      ...StyleSheet.absoluteFillObject,
                      borderRadius: 10,
                      backgroundColor: curve,
                      opacity: 0.2,
                    }}
                  />
                  <View
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 6,
                      borderWidth: 2,
                      borderColor: dark ? "#202331" : "#365f61",
                      backgroundColor: dark ? midnight.sand : "#bdcfcb",
                    }}
                  />
                </View>
              )}
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{
                  color: i === j ? curve : sub,
                  fontWeight: i === j ? "700" : "500",
                  fontSize: 12,
                }}
              >
                {d.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </Reveal>
    </View>
  );
}
export function SpendingBars({
  rows,
  hi,
  dark,
  hidden,
  period,
  point,
  select,
  set,
}: Props & {
  point: number | null;
  select: (n: number | null) => void;
  period: number;
  set: (n: number) => void;
}) {
  const data = series(rows, hi, period);
  const peak = Math.max(1, ...data.map((x) => x.amount));
  const ink = dark ? "#fff" : "#203238";
  return (
    <View style={{ gap: space.sm }}>
      <View
        style={{
          borderRadius: 32,
          backgroundColor: dark ? midnight.surface : "#e2e9e9",
          padding: 4,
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
                backgroundColor:
                  period === i
                    ? dark
                      ? midnight.sand
                      : "#ffffff"
                    : "transparent",
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                height: 36,
                borderRadius: 32,
              }}
            >
              <Text
                style={{
                  color:
                    period === i
                      ? "#203238"
                      : dark
                        ? midnight.muted
                        : "#52676a",
                  fontWeight: "700",
                  fontSize: 14,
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
          paddingTop: 8,
          gap: space.xs,
        }}
      >
        <Text
          style={{ fontSize: 14, color: dark ? midnight.muted : "#52676a" }}
        >
          {point !== null
            ? period === 2
              ? data[point]!.label
              : period === 1
                ? (hi ? "सप्ताह · " : "Week of ") + data[point]!.date
                : data[point]!.date
            : (hi
                ? ["पिछले 7 दिन", "पिछले 7 हफ़्ते", "पिछले 7 महीने"]
                : ["Last 7 days", "Last 7 weeks", "Last 7 months"])[period]}
        </Text>
        <Text
          style={{
            color: ink,
            fontWeight: "700",
            fontSize: 36,
            letterSpacing: -1,
          }}
        >
          {hidden
            ? "••••"
            : money(point === null ? sum(data) : data[point]!.amount)}
        </Text>
        <Reveal
          key={period}
          style={{ flexDirection: "row", paddingTop: space.sm }}
        >
          {data.map((v, i) => {
            const active = i === (point ?? 6);
            const c = dark
              ? active
                ? midnight.sand
                : midnight.fog
              : active
                ? "#456466"
                : "#89a5a2";
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityState={{ selected: i === point }}
                onPress={() => select(i === point ? null : i)}
                accessibilityLabel={
                  hidden ? v.label : v.label + " " + money(v.amount)
                }
                style={{ flex: 1, gap: space.xs, alignItems: "center" }}
              >
                <View
                  style={{
                    height: 104,
                    width: "56%",
                    backgroundColor: dark ? midnight.raised : "#e2e9e9",
                    borderRadius: 16,
                    justifyContent: "flex-end",
                  }}
                >
                  <View
                    style={{
                      backgroundColor: c,
                      borderRadius: 16,
                      height:
                        hidden || !v.amount
                          ? 0
                          : Math.max(4, (104 * v.amount) / peak),
                    }}
                  />
                </View>
                <Text
                  style={{
                    fontSize: 12,
                    color: active ? ink : dark ? midnight.muted : "#52676a",
                    fontWeight: active ? "700" : "400",
                  }}
                >
                  {v.label}
                </Text>
              </Pressable>
            );
          })}
        </Reveal>
      </View>
    </View>
  );
}
