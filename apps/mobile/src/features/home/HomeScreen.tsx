import { Session, useAndroidBack, useCheckpoint } from "../../storage/session";
import { Text, TextInput, Wordmark } from "../../design/Typography";
import { useContext } from "react";
import { surface, PreviewStart } from "../../design/Surface";
import { Sunset } from "../../finance/Spending";
import { space } from "../../design/grid";
import { Mark } from "../../design/Mark";
import { Dashboard } from "../../finance/Dashboard";
import { localSource, legacy } from "../../finance/books";
import { useMemo } from "react";
import { useEffect, useState, type ReactNode } from "react";
import { View, Pressable, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Wallet,
  GraduationCap,
  House,
  Users,
  BriefcaseBusiness,
  Plane,
  ChartPie,
  Target,
  Keyboard,
  NotebookPen,
  TrendingUp,
  type LedgerIcon,
} from "../../design/icons";
import { parseINR } from "@ledger/core";
import type { Store } from "../../account/cloud";
import { WalletArt } from "./WalletArt";
const blue = "#b7315a",
  ink = "#231b30",
  muted = "#6e5f6a",
  light = "#fff0ee";
type Choice = [string, LedgerIcon, string];
function Button({
  onPress,
  children,
}: {
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [s.btn, { opacity: pressed ? 0.8 : 1 }]}
    >
      <Text style={s.white}>{children}</Text>
      <ArrowRight size={21} color="white" />
    </Pressable>
  );
}
function Logo() {
  return (
    <View style={[s.row, { justifyContent: "center" }]}>
      <Mark />
      <Wordmark />
    </View>
  );
}
function Options({
  items,
  value,
  select,
}: {
  items: Choice[];
  value: number[];
  select: (i: number) => void;
}) {
  return (
    <View style={{ gap: space.xs }}>
      {items.map(([name, Icon, hint], i) => {
        const active = value.includes(i);
        return (
          <Pressable
            key={name}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: active }}
            onPress={() => select(i)}
            style={[
              s.row,
              s.option,
              active && { backgroundColor: light, borderColor: blue },
            ]}
          >
            <View
              style={[
                s.icon,
                {
                  backgroundColor: active
                    ? blue
                    : ["#fff0ee", "#f7eafa", "#fff3d9"][i % 3],
                },
              ]}
            >
              <Icon
                size={21}
                color={
                  active ? "white" : ["#bd315a", "#823b92", "#ae611c"][i % 3]
                }
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.bold}>{name}</Text>
              {!!hint && <Text style={s.small}>{hint}</Text>}
            </View>
            <View
              style={[
                s.tick,
                active && { borderColor: blue, backgroundColor: blue },
              ]}
            >
              {active && <Check color="white" size={15} />}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
export default function HomeScreen({
  store,
  account,
  signedIn,
}: {
  store: Store;
  account: ReactNode;
  signedIn: boolean;
}) {
  const source = useMemo(
    () => store.source ?? localSource(legacy(store.since(0))),
    [store],
  );
  const session = useContext(Session);
  type Setup = {
    step: number;
    profiles: number[];
    hi: boolean;
    goal: number;
    quick: number;
    budget: string;
    editing: boolean;
  };
  const [prior] = useState(() => session?.read<Setup>("setup"));
  const [editing, configure] = useState(prior?.editing ?? false);
  const p = store.prefs;
  const [saved, remember] = useState(p);
  const [saving, setSaving] = useState(false),
    [failure, setFailure] = useState(false);
  const preview = useContext(PreviewStart);
  const initial = preview
    ? ["Welcome", "Profiles", "Priorities", "Entry", "Budget"].indexOf(preview)
    : -1;
  const [step, go] = useState(
      prior?.step ??
        (!preview || preview === "Splash"
          ? -1
          : initial >= 0
            ? initial
            : preview === "Sign in" || preview === "Sign up"
              ? 0
              : 5),
    ),
    [hi, language] = useState(prior?.hi ?? p?.hi ?? false),
    [profiles, profile] = useState(prior?.profiles ?? p?.profiles ?? [0]),
    [goal, focus] = useState(prior?.goal ?? p?.goal ?? 0),
    [quick, mode] = useState(prior?.quick ?? p?.quick ?? 0),
    [budget, setBudget] = useState(
      prior?.budget ?? (p?.budget ? (p.budget / 100).toFixed(2) : ""),
    ),
    [limit, setLimit] = useState(p?.budget ?? 0),
    [error, warn] = useState(false);
  useEffect(() => {
    if (preview === "Splash" || step !== -1) return;
    const timer = setTimeout(() => go(p ? 5 : 0), 1200);
    return () => clearTimeout(timer);
  }, []);
  const t = (en: string, h: string) => (hi ? h : en);
  const choices: Choice[] = [
    [t("Personal", "व्यक्तिगत"), Wallet, t("Everyday spending", "रोज़ के खर्च")],
    [
      t("Household", "घर"),
      House,
      t("Groceries, utilities and rent", "राशन, बिल और किराया"),
    ],
    [
      t("Family", "परिवार"),
      Users,
      t("Expenses for your family", "परिवार के खर्च"),
    ],
    [
      t("Student", "छात्र"),
      GraduationCap,
      t("Pocket money and classes", "जेब खर्च और पढ़ाई"),
    ],
    [
      t("Work", "काम"),
      BriefcaseBusiness,
      t("Business and freelance costs", "व्यापार के खर्च"),
    ],
    [t("Travel", "यात्रा"), Plane, t("Trips and holidays", "सफ़र और छुट्टियाँ")],
  ];
  const goals: Choice[] = [
    [
      t("Track my spending", "खर्च पर नज़र"),
      ChartPie,
      t("See recent purchases first", "हाल के खर्च देखें"),
    ],
    [
      t("Stay on budget", "बजट में रहें"),
      Target,
      t("See what’s left each day", "हर दिन का बचा बजट देखें"),
    ],
    [
      t("Understand my habits", "खर्च समझें"),
      TrendingUp,
      t("Find my biggest expenses", "सबसे बड़े खर्च देखें"),
    ],
  ];
  const methods: Choice[] = [
    [
      t("Amount first", "पहले रकम"),
      Keyboard,
      t("Enter a number and a short note", "रकम और विवरण लिखें"),
    ],
    [
      t("Quick picks", "झटपट चुनें"),
      NotebookPen,
      t("Start with a frequent expense", "आम खर्च चुनकर शुरू करें"),
    ],
  ];
  const tags = hi
    ? [
        "खाना,यात्रा,खरीदारी",
        "राशन,दूध,बिजली",
        "स्कूल,दवा,राशन",
        "कैंटीन,बस,किताबें",
        "सामान,इंटरनेट,यात्रा",
        "होटल,टिकट,खाना",
      ]
    : [
        "Food,Transport,Shopping",
        "Groceries,Milk,Electricity",
        "School,Medicine,Groceries",
        "Canteen,Bus,Books",
        "Supplies,Internet,Taxi",
        "Hotel,Tickets,Meals",
      ];
  const picks = [...new Set(profiles.flatMap((i) => tags[i]!.split(",")))];
  const back = () => {
    warn(false);
    if (saving) return;
    if (step === 1 && editing && saved) {
      profile(saved.profiles);
      language(saved.hi);
      focus(saved.goal);
      mode(saved.quick);
      setBudget(saved.budget ? (saved.budget / 100).toFixed(2) : "");
      configure(false);
      go(7);
    } else go(step - 1);
  };
  useAndroidBack(step > 0 && step <= 4, () => {
    back();
    return true;
  });
  useCheckpoint(() => {
    if (step < 0) return;
    try {
      session?.write(
        "setup",
        step <= 4 ? { step, hi, profiles, goal, quick, budget, editing } : null,
      );
    } catch {
      // Storage may already have been closed during Android activity teardown.
      setFailure(true);
    }
  }, step >= 5);
  const input = (value: string, change: (v: string) => void, label: string) => (
    <TextInput
      style={[s.input, { flex: 1, minWidth: 0 }]}
      placeholderTextColor={muted}
      accessibilityLabel={label}
      keyboardType="decimal-pad"
      placeholder="0.00"
      value={value}
      onChangeText={(v) => {
        change(v);
        warn(false);
      }}
    />
  );
  const invalid = error && (
    <Text accessibilityRole="alert" style={{ color: "#ab342a" }}>
      {t("Check the amount and try again.", "रकम जाँचकर फिर कोशिश करें।")}
    </Text>
  );
  async function complete(value: number, next = 5, hindi = hi) {
    if (saving) return;
    setSaving(true);
    setFailure(false);
    try {
      await store.save?.({ hi: hindi, profiles, goal, quick, budget: value });
      setLimit(value);
      language(hindi);
      remember({ hi: hindi, profiles, goal, quick, budget: value });
      configure(false);
      go(editing ? 7 : next);
    } catch {
      setFailure(true);
    } finally {
      setSaving(false);
    }
  }
  const frame = (content: ReactNode, bottom?: ReactNode) => (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff9f6" }}>
      <Sunset dark={false} />
      <ScrollView
        key={step}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.page}
      >
        {failure && (
          <Text accessibilityRole="alert" style={{ color: "#ab342a" }}>
            {t(
              "Could not save. Check your connection and retry.",
              "सेव नहीं हुआ। फिर कोशिश करें।",
            )}
          </Text>
        )}
        {saving && <Text style={s.small}>{t("Saving…", "सेव हो रहा है…")}</Text>}
        {content}
      </ScrollView>
      {bottom && (
        <View
          style={{
            paddingHorizontal: space.md,
            paddingBottom: space.sm,
            paddingTop: space.xs,
          }}
        >
          {bottom}
        </View>
      )}
    </SafeAreaView>
  );
  if (step < 0)
    return frame(
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          gap: space.md,
        }}
      >
        <Mark size={88} />
        <Wordmark size={56} color="#401933" />
        {preview === "Splash" && (
          <Button onPress={() => go(0)}>Start preview</Button>
        )}
      </View>,
    );
  if (step === 0)
    return frame(
      <>
        <Logo />
        <View style={{ height: 160, flexGrow: 1, justifyContent: "center" }}>
          <WalletArt />
        </View>
        <View style={[surface.sheet, { paddingHorizontal: space.sm }]}>
          <Text
            style={[
              s.title,
              { fontSize: 32, lineHeight: 40, textAlign: "center" },
            ]}
          >
            {t("Everyday money,", "रोज़ का हिसाब,")}
            {"\n"}
            <Text
              style={{
                color: blue,
                fontSize: 32,
                lineHeight: 40,
                fontWeight: "700",
              }}
            >
              {t("made simple.", "अब आसान।")}
            </Text>
          </Text>
          <Text style={[s.body, { textAlign: "center" }]}>
            {t(
              "Log expenses, plan your month and see where your money goes.",
              "खर्च लिखें, महीने का बजट बनाएँ और जानें पैसा कहाँ जाता है।",
            )}
          </Text>
          <View style={[s.row, { justifyContent: "center" }]}>
            {["English", "हिन्दी"].map((name, i) => (
              <Pressable
                accessibilityRole="button"
                key={name}
                onPress={() => language(!!i)}
                style={[
                  s.chip,
                  hi === !!i && { backgroundColor: light, borderColor: blue },
                ]}
              >
                <Text
                  style={{
                    color: hi === !!i ? blue : muted,
                    fontWeight: "600",
                  }}
                >
                  {name}
                </Text>
              </Pressable>
            ))}
          </View>
          <Button onPress={() => go(1)}>{t("Get started", "शुरू करें")}</Button>
          <View style={{ alignItems: "center", gap: space.xs }}>
            {!signedIn && account}
            <Pressable
              accessibilityRole="button"
              onPress={() => complete(limit)}
            >
              <Text style={s.link}>{t("Skip setup", "सीधे आगे बढ़ें")}</Text>
            </Pressable>
          </View>
        </View>
      </>,
    );
  if (step <= 4) {
    const titles = [
      "",
      t("What do you manage?", "आप क्या संभालते हैं?"),
      t("What matters most?", "सबसे ज़रूरी क्या है?"),
      t("How do you add expenses?", "खर्च कैसे लिखना चाहेंगे?"),
      t("Set a monthly budget", "महीने का बजट चुनें"),
    ];
    return frame(
      <>
        <View style={s.row}>
          <Pressable accessibilityLabel="Back" hitSlop={10} onPress={back}>
            <ArrowLeft color="white" />
          </Pressable>
          <View style={[s.row, { flex: 1, gap: space.xs }]}>
            {[1, 2, 3, 4].map((n) => (
              <View
                key={n}
                style={{
                  height: 8,
                  borderRadius: 4,
                  flex: 1,
                  backgroundColor: n <= step ? "white" : "#ffffff4d",
                }}
              />
            ))}
          </View>
          <Text style={[s.small, { color: "white" }]}>{step} / 4</Text>
        </View>
        <Text style={[s.title, { color: "white" }]}>{titles[step]}</Text>
        <View style={[surface.sheet, { padding: space.sm }]}>
          <Text style={s.body}>
            {
              [
                "",
                t(
                  "Choose one or more to tailor your shortcuts.",
                  "एक या अधिक विकल्प चुनें।",
                ),
                t(
                  "Pick what to show first on your home screen.",
                  "होम स्क्रीन पर पहले क्या देखना है?",
                ),
                t(
                  "Choose your starting point for new entries.",
                  "नई एंट्री का तरीका चुनें।",
                ),
                t(
                  "Optional. You can change this anytime.",
                  "वैकल्पिक। इसे कभी भी बदल सकते हैं।",
                ),
              ][step]
            }
          </Text>
          {step === 1 ? (
            <Options
              items={choices}
              value={profiles}
              select={(i) =>
                profile(
                  profiles.includes(i)
                    ? profiles.length === 1
                      ? profiles
                      : profiles.filter((n) => n !== i)
                    : [...profiles, i],
                )
              }
            />
          ) : step === 2 ? (
            <Options items={goals} value={[goal]} select={focus} />
          ) : step === 3 ? (
            <Options items={methods} value={[quick]} select={mode} />
          ) : (
            <>
              <View style={s.row}>
                <Text style={s.title}>₹</Text>
                {input(budget, setBudget, t("Monthly budget", "महीने का बजट"))}
              </View>
              {invalid}
              <View style={[s.row, { flexWrap: "wrap" }]}>
                {[5000, 15000, 30000].map((v) => (
                  <Pressable
                    key={v}
                    onPress={() => {
                      setBudget(String(v));
                      warn(false);
                    }}
                    style={[
                      s.chip,
                      { paddingHorizontal: space.xs, flexGrow: 1 },
                      Number(budget) === v && {
                        backgroundColor: light,
                        borderColor: blue,
                      },
                    ]}
                  >
                    <Text style={s.link}>₹{v.toLocaleString("en-IN")}</Text>
                  </Pressable>
                ))}
              </View>
              <Pressable
                onPress={() => {
                  setBudget("");

                  warn(false);
                  void complete(0);
                }}
              >
                <Text style={s.link}>
                  {t("Continue without a budget", "बिना बजट के आगे बढ़ें")}
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </>,
      <Button
        onPress={() => {
          if (step === 4) {
            const value = parseINR(budget);
            if (budget && !value) return warn(true);
            return void complete(value ?? 0);
          }
          go(step + 1);
        }}
      >
        {step === 4
          ? t("Show my dashboard", "डैशबोर्ड देखें")
          : t("Continue", "आगे बढ़ें")}
      </Button>,
    );
  }
  return (
    <Dashboard
      source={source}
      prefs={{ hi, profiles, quick, goal, budget: limit }}
      settings={account}
      edit={() => {
        configure(true);
        go(1);
      }}
      picks={picks}
      profile={profiles.map((i) => choices[i]![0]).join(" + ")}
      changeLanguage={() => complete(limit, 7, !hi)}
      showMore={step === 7}
    />
  );
}
const s = StyleSheet.create({
  page: { flexGrow: 1, padding: space.md, gap: space.md },
  row: { flexDirection: "row", alignItems: "center", gap: space.xs },
  icon: {
    height: 40,
    width: 40,
    borderRadius: 16,
    backgroundColor: light,
    justifyContent: "center",
    alignItems: "center",
  },
  title: { color: ink, fontSize: 29, fontWeight: "800", letterSpacing: -1 },
  bold: { fontSize: 16, fontWeight: "700", color: ink },
  body: { fontSize: 16, lineHeight: 24, color: muted },
  small: { fontSize: 13, color: muted, lineHeight: 20 },
  white: { fontSize: 17, fontWeight: "700", color: "white" },
  link: { color: blue, textAlign: "center", fontWeight: "600", fontSize: 15 },
  btn: {
    ...surface.action,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
    backgroundColor: blue,
    minHeight: 56,
  },
  chip: {
    paddingVertical: space.xs,
    paddingHorizontal: space.sm,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#f1dfde",
    backgroundColor: "white",
  },
  option: {
    borderWidth: 1,
    borderColor: "#f4e5e3",
    borderRadius: 16,
    padding: space.xs,
    minHeight: 64,
    backgroundColor: "white",
  },
  tick: {
    width: 24,
    height: 24,
    borderWidth: 1.5,
    borderRadius: 11,
    borderColor: "#ded0d7",
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    backgroundColor: "white",
    color: ink,
    fontSize: 29,
    padding: space.sm,
    borderRadius: 16,
    borderColor: "#f1dfde",
    borderWidth: 1,
  },
});
