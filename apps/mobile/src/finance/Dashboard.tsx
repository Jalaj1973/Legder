import { Launch } from "../design/Launch";
import { midnight } from "../design/midnight";
import Svg, { Circle, Path } from "react-native-svg";
import { BalanceArt } from "../design/BalanceArt";
import { Reveal } from "../design/Motion";
import { Session, useAndroidBack, useCheckpoint } from "../storage/session";
import type { ReceiptChoices } from "./receiptAmount";
import { Text, TextInput, Wordmark } from "../design/Typography";
import {
  Savings,
  Coffee,
  Bus,
  Basket,
  Medicine,
  Rent,
  Electricity,
  Calendar,
  Split,
  Milk,
} from "../design/icons";
import { useContext } from "react";
import { PreviewStart, PreviewDark } from "../design/Surface";
import { Languages, SlidersHorizontal } from "../design/icons";
import { BookOpen } from "../design/icons";
import { space } from "../design/grid";
import { Mark } from "../design/Mark";
import { useState, useEffect, useRef, type ReactNode } from "react";
import {
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Modal,
  ScrollView,
  Pressable,
  StyleSheet,
  Image,
  Switch,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  House,
  ChartPie,
  History,
  LayoutGrid,
  Plus,
  ArrowLeft,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronRight,
  Wallet,
  Mic,
  ScanLine,
  QuickEntry,
  Eye,
  EyeOff,
  Users,
  ShoppingBag,
  Utensils,
  Car,
  Banknote,
  Receipt,
  Sun,
  Moon,
  HeartPulse,
  Tag,
  ArrowLeftRight,
  AskLedger,
  HandCoins,
  Check,
  Settings2,
  Clock,
  type LedgerIcon,
} from "../design/icons";
import { parseINR } from "@ledger/core";
import {
  type Item,
  type Kind,
  newItem,
  spending,
  money,
  sum,
  balance,
  breakdown,
  interpret,
  answer,
  receipt,
  owed,
  today,
  dateKey,
  schema,
} from "./model";
import { type Book, type Source } from "./books";
import { ThemeBackdrop, WeekLine, SpendingBars } from "./Spending";

import { scan, speak } from "./capture";
import type { Preferences } from "../account/cloud";
function SearchGlass({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Circle cx={10} cy={10} r={7} stroke={color} strokeWidth={2} />
      <Path
        d="M15 15L21 21"
        strokeWidth={2}
        stroke={color}
        strokeLinecap="round"
      />
    </Svg>
  );
}

const colors = [
  "#5b7876",
  "#eea46f",
  "#e99852",
  "#4caa98",
  "#6089bc",
  "#e25867",
];
const symbols: Record<string, LedgerIcon> = {
  Bag: ShoppingBag,
  Food: Utensils,
  Travel: Car,
  Home: House,
  Health: HeartPulse,
  Income: Banknote,
  Bills: Receipt,
  Study: BookOpen,
};
const pages = ["Home", "Activity", "Add", "Insights", "More"];
const navIcons = [House, History, Plus, ChartPie, LayoutGrid];
const transactions = ["Expense", "Income", "Transfer", "Split"];
const types: Record<string, Kind[]> = {
  Wallets: ["Account"],
  Categories: ["Category"],
  Household: ["Tracker", "Bill"],
  Udhaar: ["Lent", "Borrowed", "Split"],
  Goals: ["Goal"],
};
const defaults = ["Cash", "Bank"];
type Work = {
  key: string;
  bookId: string;
  draft: Item;
  price: string;
  people: string;
  thumb: boolean;
  choices?: ReceiptChoices;
  back: string;
  page: string;
};
type Screen = {
  bookId: string;
  stack: string[];
  positions: Record<string, number>;
  dark: boolean;
  hidden: boolean;
  query: string;
  filter: string;
  category: string;
  wallet: string;
  date: string;
  min: string;
  max: string;
  calendar: boolean;
  offset: number;
  command: string;
  reply: string;
  invite: string;
  point: number | null;
  period: number;
  current?: Work;
  dirty: boolean;
};
const draftId = () =>
  Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
type Props = {
  source: Source;
  prefs: Preferences;
  settings: ReactNode;
  edit: () => void;
  picks: string[];
  profile: string;
  accountName: string;
  changeLanguage: () => void;
  showMore: boolean;
};
export function Dashboard({
  source,
  prefs,
  settings,
  edit,
  picks,
  profile,
  accountName,
  changeLanguage,
  showMore,
}: Props) {
  const preview = useContext(PreviewStart);
  const previewDark = useContext(PreviewDark);
  const session = useContext(Session);
  const [nickname, rename] = useState(
    () => session?.read<string>("displayName", true) ?? "",
  );
  const displayName = nickname.trim() || accountName;
  const [restore] = useState(() => {
    const data = session?.read<Screen>("screen");
    return data && source.books.some((b) => b.id === data.bookId)
      ? data
      : undefined;
  });
  const [pending, storeDrafts] = useState(
    () => session?.read<Work[]>("drafts", true) ?? [],
  );
  const restoredForm = restore?.current;
  const initialPage = showMore
    ? "More"
    : preview &&
        [
          ...pages,
          ...Object.keys(types),
          "Family",
          "Voice",
          "Ask",
          "Scan",
          "Type",
        ].includes(preview)
      ? preview
      : "Home";
  const [stack, navigate] = useState<string[]>(
    restore?.stack ??
      (initialPage === "Home" ? ["Home"] : ["Home", initialPage]),
  );
  const page = stack[stack.length - 1]!;
  const [back, setBack] = useState(restoredForm?.back ?? "Home"),
    [key, identify] = useState(restoredForm?.key ?? draftId),
    [prompt, showPrompt] = useState(false),
    [barPeriod, setPeriod] = useState(restore?.period ?? 0),
    [point, setPoint] = useState<number | null>(restore?.point ?? null),
    [dark, theme] = useState(restore?.dark ?? previewDark),
    [hidden, hide] = useState(restore?.hidden ?? false);
  const [book, choose] = useState(
      source.books.find((b) => b.id === restore?.bookId) ?? source.books[0]!,
    ),
    [rows, update] = useState<Item[]>([]),
    [draft, set] = useState(restoredForm?.draft ?? newItem()),
    [price, amount] = useState(restoredForm?.price ?? ""),
    [busy, working] = useState(""),
    [err, error] = useState(""),
    [confirm, ask] = useState(false);
  const [query, input] = useState(restore?.query ?? ""),
    [filter, select] = useState(restore?.filter ?? "All"),
    [category, filterCat] = useState(restore?.category ?? "All"),
    [wallet, filterWallet] = useState(restore?.wallet ?? "All"),
    [date, filterDay] = useState(restore?.date ?? ""),
    [min, minimum] = useState(restore?.min ?? ""),
    [max, maximum] = useState(restore?.max ?? ""),
    [calendar, showCalendar] = useState(restore?.calendar ?? false),
    [offset, monthOffset] = useState(restore?.offset ?? 0),
    [invite, member] = useState(restore?.invite ?? ""),
    [command, phrase] = useState(restore?.command ?? ""),
    [reply, say] = useState(restore?.reply ?? ""),
    [people, names] = useState(restoredForm?.people ?? ""),
    [thumb, keep] = useState(restoredForm?.thumb ?? false);
  const [choices, showChoices] = useState<ReceiptChoices | undefined>(
    restoredForm?.choices,
  );
  const lock = useRef(false);
  const hi = prefs.hi;
  const t = (en: string, h: string) => (hi ? h : en);
  const titles: Record<string, string> = {
    Home: "होम",
    Activity: "विवरण",
    Add: "जोड़ें",
    Insights: "विश्लेषण",
    More: "सेटिंग्स",
    Expense: "खर्च",
    Income: "आय",
    Transfer: "ट्रांसफर",
    Split: "बँटवारा",
    Wallets: "खाते",
    Categories: "श्रेणियाँ",
    Household: "घर",
    Udhaar: "उधार",
    Goals: "लक्ष्य",
    Family: "परिवार",
    Scan: "बिल",
    Voice: "बोलें",
    Ask: "पूछें",
  };
  const tr = (v: string) => (hi ? titles[v] || v : v);
  const bg = dark ? midnight.background : "#f6f8f8",
    card = dark ? midnight.surface : "#fff",
    ink = dark ? midnight.ink : "#203238",
    sub = dark ? midnight.muted : "#52676a",
    brand = dark ? midnight.sand : "#365f61",
    tint = dark ? midnight.raised : "#e1ebea",
    line = dark ? midnight.border : "#dce5e4";
  const flat = page === "Activity" || page === "Insights";
  const accent = dark ? midnight.sand : "#bdcfcb";
  const sheet = {
    backgroundColor: card,
    borderRadius: 32,
    padding: space.sm,
    gap: space.sm,
  };
  const active = book.id === source.books[0]!.id;
  const budget = active ? prefs.budget : 0;
  const positions = useRef<Record<string, number>>(restore?.positions ?? {});
  const scrollTarget = useRef({ page, y: positions.current[page] ?? 0 });
  if (scrollTarget.current.page !== page)
    scrollTarget.current = { page, y: positions.current[page] ?? 0 };
  const scroll = useRef<ScrollView>(null);
  const [ready, loaded] = useState(false);
  function trackScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    positions.current[page] = Math.max(0, event.nativeEvent.contentOffset.y);
  }
  function restoreScroll() {
    const target = scrollTarget.current;
    if (ready && target.page === page && target.y) {
      scroll.current?.scrollTo({ y: target.y, animated: false });
      target.y = 0;
    }
  }
  useEffect(() => {
    if (ready) {
      const frame = requestAnimationFrame(restoreScroll);
      return () => cancelAnimationFrame(frame);
    }
  }, [ready, page]);
  const formOpen = page === "Add" || page === "Payment";
  const fingerprint = formOpen
    ? JSON.stringify([draft, price, people, thumb])
    : "";
  const baseline = useRef(restore?.dirty ? "" : fingerprint);
  const dirty = formOpen && baseline.current !== fingerprint;
  const work: Work = {
    key,
    bookId: book.id,
    page,
    back,
    draft: thumb ? draft : { ...draft, receipt: undefined },
    price,
    people,
    thumb,
    choices,
  };
  function draftsForSave() {
    return dirty ? [work, ...pending.filter((x) => x.key !== key)] : pending;
  }
  const [storageError, storageFailed] = useState(false);
  function checkpoint(list: Work[], history = stack) {
    try {
      if (formOpen) session?.write("drafts", list);
      const snapshot: Screen = {
        bookId: book.id,
        stack: history,
        positions: positions.current,
        dark,
        hidden,
        query,
        filter,
        category,
        wallet,
        date,
        min,
        max,
        calendar,
        offset,
        invite,
        command,
        reply,
        point,
        period: barPeriod,
        dirty: formOpen && history === stack && dirty,
        current: formOpen && history === stack ? work : undefined,
      };
      session?.write("screen", snapshot);
      storageFailed(false);
      return true;
    } catch {
      storageFailed(true);
      return false;
    }
  }
  useCheckpoint(() => {
    checkpoint(draftsForSave());
  });
  function go(p: string) {
    if (p !== page) {
      navigate((old) => (p === "Home" ? ["Home"] : [...old, p]));
      if (p !== "Add") {
        say("");
        phrase("");
      }
    }
    error("");
    ask(false);
  }
  function leave(saveDraft = false, destination?: string) {
    const list = saveDraft
      ? draftsForSave()
      : pending.filter((x) => x.key !== key);
    const history = stack.slice(0, -1);
    if (destination && history[history.length - 1] !== destination) {
      const index = history.lastIndexOf(destination);
      history.splice(index < 0 ? 1 : index + 1);
      if (index < 0 && destination !== "Home") history.push(destination);
    }
    if (formOpen) {
      if (!checkpoint(list, history) && saveDraft) return;
      storeDrafts(list);
      identify(draftId());
      set(newItem());
      amount("");
      names("");
      keep(false);
      showChoices(undefined);
    }
    showPrompt(false);
    ask(false);
    error("");
    if (!formOpen || destination) {
      say("");
      phrase("");
    }
    navigate(history.length ? history : ["Home"]);
  }
  function previous() {
    if (lock.current) return true;
    if (confirm) {
      ask(false);
      error("");
      return true;
    }
    if (dirty) {
      showPrompt(true);
      return true;
    }
    if (page === "Home") return false;
    leave();
    return true;
  }
  useAndroidBack(true, previous);
  function resume(w: Work) {
    identify(w.key);
    set(w.draft);
    amount(w.price);
    names(w.people);
    keep(w.thumb);
    showChoices(w.choices);
    baseline.current = "";
    setBack(w.back);
    positions.current[w.page] = 0;
    navigate(w.back === "Home" ? ["Home", w.page] : ["Home", w.back, w.page]);
  }
  function resetBook() {
    positions.current = {};
    monthOffset(0);
    input("");
    filterCat("All");
    filterWallet("All");
    filterDay("");
    minimum("");
    maximum("");
    select("All");
    showCalendar(false);
    member("");
    setPoint(null);
    setPeriod(0);
  }
  async function task(
    label: string,
    fn: () => Promise<void>,
    msg = "Could not save or load. Check your connection and refresh before retrying.",
  ) {
    if (lock.current) return;
    lock.current = true;
    working(label);
    error("");
    try {
      await fn();
    } catch {
      error(msg);
    } finally {
      lock.current = false;
      working("");
    }
  }
  function open(b: Book) {
    return task("Loading entries…", async () => {
      const records = await source.load(b);
      choose(b);
      update(records);
      resetBook();
      go("Home");
    });
  }
  useEffect(() => {
    void task("Loading entries…", async () => {
      update(await source.load(book));
    }).finally(() => loaded(true));
  }, [source]);
  const ordered = [...rows].sort(
    (a, b) =>
      b.date.localeCompare(a.date) || (b.created || 0) - (a.created || 0),
  );
  const records = ordered.filter((r) => transactions.includes(r.kind));
  const wallets = [
    ...defaults,
    ...rows.filter((x) => x.kind === "Account").map((x) => x.name),
  ];
  const custom = rows.filter((x) => x.kind === "Category");
  const categories = [
    ...new Set([
      ...picks,
      ...custom.map((c) => c.name),
      "Food",
      "Travel",
      "Groceries",
      "Bills",
      "Health",
      "Shopping",
      "Salary",
      "Other",
      ...records.map((r) => r.category),
    ]),
  ];
  const now = new Date(),
    monthDate = new Date(now.getFullYear(), now.getMonth() + offset, 1),
    month = dateKey(monthDate).slice(0, 7),
    monthName = monthDate.toLocaleDateString(hi ? "hi-IN" : "en-IN", {
      month: "long",
      year: "numeric",
    });
  const current = records.filter(
    (x) => x.date.startsWith(month) && x.date <= today(),
  );
  const costs = current.filter(spending),
    spent = sum(costs),
    income = sum(current.filter((x) => x.kind === "Income"));
  const budgetLeft = budget - spent;
  const groups = breakdown(costs).map(([name, value], i) => ({
    name,
    value,
    color:
      custom.find((c) => c.name === name)?.color ||
      (dark ? midnight.categories : colors)[i % colors.length]!,
  }));
  const editAllowed = (r: Item) => book.owner || r.author === source.user;
  function patch(values: Partial<Item>) {
    set((r) => ({ ...r, ...values }));
    error("");
  }
  function start(
    entry: Item & { choices?: ReceiptChoices } = newItem(),
    origin = page,
  ) {
    const { choices, ...r } = entry;
    showChoices(choices);
    identify(draftId());
    baseline.current =
      !r.id && (r.amount || r.name || r.receipt || choices)
        ? ""
        : JSON.stringify([
            r,
            r.amount ? String(r.amount / 100) : "",
            r.people.join(", "),
            !!r.receipt && !!r.id,
          ]);
    positions.current.Add = 0;
    setBack(origin);
    set(r);
    amount(r.amount ? String(r.amount / 100) : "");
    names(r.people.join(", "));
    keep(!!r.receipt && !!r.id);
    go("Add");
  }
  async function persist(item: Item, dest: string) {
    const record = {
      ...item,
      created: item.created || Date.now(),
      id:
        item.id ||
        Date.now().toString(36) + "-" + Math.random().toString(36).slice(2),
    };
    if (!schema.safeParse(record).success)
      return error("Check the amount, name, notes and date.");
    await task("Saving…", async () => {
      const saved = await source.put(book, record);
      update((old) => [
        ...(saved.removed ? [] : [saved]),
        ...old.filter((x) => x.id !== saved.id),
      ]);
      if (formOpen) leave(false, dest);
      else go(dest);
    });
  }
  const k = draft.kind;
  function save() {
    const value =
      parseINR(price) ??
      (!price && ["Account", "Category"].includes(k) ? 0 : null);
    if (value === null || value > 1e12 || value < draft.paid)
      return error(
        t("Check the amount and try again.", "रकम जाँचकर फिर कोशिश करें।"),
      );
    const d = new Date(draft.date + "T12:00:00");
    if (
      !Number.isFinite(d.getTime()) ||
      dateKey(d) !== draft.date ||
      (!["Bill", "Goal"].includes(k) && draft.date > today())
    )
      return error(
        "Enter a valid date. Only goals and bills can be future dated.",
      );
    const name =
      draft.name.trim() ||
      (transactions.includes(k)
        ? k === "Transfer"
          ? draft.from + " → " + draft.to
          : draft.category
        : "");
    if (!name) return error("Enter a name.");
    const original = rows.find((x) => x.id === draft.id)?.name;
    if (
      draft.id &&
      original &&
      original !== name &&
      (k === "Account" || k === "Category") &&
      records.some((x) => [x.from, x.to, x.category].includes(original))
    )
      return error("This name is in use. Create a new one instead.");
    if (
      original !== name &&
      ((k === "Account" && wallets.includes(name)) ||
        (k === "Category" && categories.includes(name)))
    )
      return error("That name is already in use.");
    if (k === "Transfer" && draft.from === draft.to)
      return error("Choose two different accounts.");
    const peopleList = people
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    if (k === "Split" && (!peopleList.length || value <= peopleList.length))
      return error(
        "Add the names of the people sharing this bill and check the amount.",
      );
    const entry = {
      ...draft,
      name,
      amount: value,
      people: peopleList,
      receipt: thumb ? draft.receipt : undefined,
    };
    if (
      (k === "Bill" || draft.repeat) &&
      draft.date !== rows.find((v) => v.id === draft.id)?.date
    )
      entry.billingDay =
        draft.billingDay && draft.cycle === draft.date
          ? draft.billingDay
          : d.getDate();
    if (k === "Split" && owed(entry) < draft.paid)
      return error("Repayments exceed this split.");
    if (
      !draft.id &&
      !confirm &&
      transactions.includes(k) &&
      records.some(
        (r) =>
          r.kind === k &&
          r.date === entry.date &&
          r.name === name &&
          r.amount === value,
      )
    ) {
      ask(true);
      return error("Possible duplicate. Save again to confirm.");
    }
    void persist(entry, back);
  }
  const text = (v: ReactNode, size = 15, bold = false, color = ink) => (
    <Text
      style={{
        fontSize: size,
        lineHeight: size <= 13 ? 16 : size <= 18 ? 24 : size <= 24 ? 32 : 48,
        fontVariant: ["tabular-nums"],
        fontWeight: bold ? "700" : "400",
        color,
        letterSpacing: size > 23 ? -1.2 : bold ? -0.3 : 0,
      }}
    >
      {v}
    </Text>
  );
  const tap = (
    label: string,
    fn: () => void,
    children: ReactNode,
    style: any = {},
  ) => (
    <Pressable
      key={label}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={!!busy}
      onPress={fn}
      style={({ pressed }) => [
        style,
        {
          opacity: pressed ? 0.72 : 1,
          transform: [{ scale: pressed ? 0.96 : 1 }],
        },
      ]}
    >
      {children}
    </Pressable>
  );
  const icon = (I: LedgerIcon, color = brand, fill = tint, size = 40) => (
    <View
      style={{
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: fill,
      }}
    >
      <I size={size === 32 ? 20 : size === 48 ? 28 : 24} color={color} />
    </View>
  );
  const panel = (children: ReactNode) => (
    <View
      style={{
        backgroundColor: card,
        padding: space.sm,
        borderRadius: 28,
        gap: space.sm,
        borderColor: line,
        borderWidth: 1,
      }}
    >
      {children}
    </View>
  );
  const primary = (label: string, fn: () => void) =>
    tap(label, fn, text(label, 16, true, dark ? bg : "white"), [
      s.primary,
      { backgroundColor: dark ? accent : ink },
    ]);
  const link = (label: string, fn: () => void) =>
    tap(label, fn, text(label, 14, true, brand), { paddingVertical: space.xs });
  const chips = (opts: string[], val: string, fn: (v: string) => void) => (
    <View style={s.wrap}>
      {opts.map((v) =>
        tap(v, () => fn(v), text(tr(v), 13, true, v === val ? "white" : ink), {
          paddingHorizontal: opts === transactions ? 0 : space.sm,
          ...(opts[0] === "All" && opts.includes("Expense")
            ? { flexGrow: 1, flexBasis: "28%", paddingHorizontal: space.xs }
            : {}),
          alignItems: "center",
          justifyContent: "center",
          minHeight: space.xl,
          paddingVertical: space.xs,
          borderRadius: 24,
          backgroundColor:
            v === val ? (dark ? "#505b71" : ink) : dark ? bg : "#f3f7f7",
          borderColor: v === val ? (dark ? "#505b71" : ink) : line,
          borderWidth: 1,
        }),
      )}
    </View>
  );
  const field = (
    label: string,
    value: string,
    fn: (v: string) => void,
    num = false,
    multi = false,
  ) => (
    <TextInput
      accessibilityLabel={label}
      value={value}
      placeholder={label}
      placeholderTextColor={sub}
      onChangeText={(v) => {
        error("");
        ask(false);
        fn(v);
      }}
      multiline={multi}
      maxLength={multi ? 3000 : 100}
      keyboardType={num ? "decimal-pad" : "default"}
      style={{
        borderWidth: 1,
        borderColor: line,
        padding: space.sm,
        color: ink,
        fontSize: 16,
        borderRadius: 16,
        backgroundColor: card,
        minHeight: multi ? 96 : 56,
      }}
    />
  );
  const heading = (label: string, more?: string) => (
    <View style={s.between}>
      {text(label, 18, true)}
      {more && link(t("See more", "और देखें"), () => go(more))}
    </View>
  );
  const navrow = (
    name: string,
    I: LedgerIcon,
    desc: string,
    fn = () => go(name),
  ) =>
    tap(
      name,
      fn,
      <>
        {icon(
          I,
          dark
            ? brand
            : ["Household", "Appearance", "Udhaar"].includes(name)
              ? "#883779"
              : ["Goals", "Categories", "Language"].includes(name)
                ? "#ac5018"
                : brand,
          dark
            ? tint
            : ["Household", "Appearance", "Udhaar"].includes(name)
              ? "#f6e9f8"
              : ["Goals", "Categories", "Language"].includes(name)
                ? "#fff0d9"
                : tint,
        )}
        <View style={s.flex}>
          {text(tr(name), 16, true)}
          {text(desc, 13, false, sub)}
        </View>
        <ChevronRight color={sub} size={18} />
      </>,
      s.row,
    );
  function row(r: Item) {
    const cat = custom.find((c) => c.name === r.category);
    const specific: [RegExp, LedgerIcon][] = [
      [/coffee|chai|tea\b|चाय/i, Coffee],
      [/bus|metro|transit/i, Bus],
      [/milk|दूध/i, Milk],
      [/rent|किराया/i, Rent],
      [/electric|power bill|बिजली/i, Electricity],
      [/pharmacy|medicine|दवा/i, Medicine],
      [/grocery|groceries|vegetable|राशन|सब्जी/i, Basket],
      [/food|lunch|dinner|breakfast|खाना/i, Utensils],
      [/travel|transport|taxi|petrol/i, Car],
      [/health|doctor/i, HeartPulse],
      [/bill/i, Receipt],
      [/study|school/i, BookOpen],
    ];
    const match = (value: string) =>
      specific.find(([pattern]) => pattern.test(value))?.[1];
    const I =
      r.kind === "Transfer"
        ? ArrowLeftRight
        : r.kind === "Income"
          ? Banknote
          : r.kind === "Split"
            ? Split
            : cat
              ? symbols[cat.icon] || Tag
              : (match(r.name) ?? match(r.category) ?? ShoppingBag);
    const green = [ShoppingBag, Basket, Banknote, Milk].includes(I);
    const orange = [Coffee, Utensils, Electricity].includes(I);
    return tap(
      "Open " + r.name + " " + r.id,
      () => start(r),
      <>
        {icon(
          I,
          dark
            ? green
              ? "#b0d4dc"
              : orange
                ? "#eac8a6"
                : brand
            : cat?.color ||
                (r.kind === "Income"
                  ? "#0e9270"
                  : orange
                    ? "#bd621d"
                    : green
                      ? "#067d65"
                      : brand),
          dark ? tint : orange ? "#fff1df" : green ? "#dcf6ed" : tint,
        )}
        <View style={s.flex}>
          <Text
            style={{
              color: ink,
              fontSize: 16,
              lineHeight: 24,
              fontWeight: "600",
            }}
            numberOfLines={1}
          >
            {r.name}
          </Text>
          {text(
            r.from +
              " · " +
              (page === "Activity"
                ? r.category
                : r.date === today()
                  ? t("Today", "आज")
                  : new Date(r.date + "T12:00:00").toLocaleDateString(
                      hi ? "hi-IN" : "en-IN",
                      { day: "numeric", month: "short" },
                    )),
            12,
            false,
            sub,
          )}
        </View>
        {text(
          hidden
            ? "••••"
            : (r.kind === "Income" ? "+" : spending(r) ? "−" : "") +
                money(r.amount),
          15,
          true,
          r.kind === "Income" ? (dark ? "#b0d4dc" : "#12695b") : ink,
        )}
      </>,
      s.row,
    );
  }
  const list = (items: Item[]) =>
    items.length
      ? items.map((r) => (
          <View
            key={r.id}
            style={{
              paddingVertical: 8,
              borderBottomWidth: 1,
              borderColor: line,
            }}
          >
            {row(r)}
          </View>
        ))
      : text(t("No entries yet.", "कोई एंट्री नहीं।"), 14, false, sub);
  const period = (
    <View style={s.between}>
      {link("‹ " + t("Previous", "पिछला"), () => monthOffset(offset - 1))}
      {text(
        monthDate.toLocaleDateString(hi ? "hi-IN" : "en-IN", {
          month: "short",
          year: "numeric",
        }),
        15,
        true,
      )}
      {offset < 0
        ? link(t("Next", "अगला") + " ›", () => monthOffset(offset + 1))
        : text(t("Current", "वर्तमान"), 13, false, sub)}
    </View>
  );
  const recent = records.filter((x) => x.date <= today());
  const home = () => {
    const budgetFirst = prefs.goal === 1 && !!budget;
    const due = records
      .filter((r) => (r.kind === "Income" || r.kind === "Expense") && r.repeat)
      .flatMap((r) => {
        const dt = new Date(r.date + "T12:00:00"),
          day = r.billingDay || dt.getDate();
        dt.setDate(1);
        dt.setMonth(dt.getMonth() + 1);
        dt.setDate(
          Math.min(
            day,
            new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate(),
          ),
        );
        const next = dateKey(dt);
        if (
          next > today() ||
          records.some(
            (x) =>
              x.subscription === (r.subscription || r.id) && x.cycle === next,
          )
        )
          return [];
        return [
          {
            ...r,
            id: "",
            author: undefined,
            version: 0,
            created: undefined,
            subscription: r.subscription || r.id,
            cycle: next,
            billingDay: day,
            date: next,
            receipt: undefined,
          },
        ];
      });
    const visible = hidden
      ? "••••••"
      : money(budgetFirst ? budgetLeft : balance(rows));
    const upcoming = rows
      .filter((r) => r.kind === "Bill" && r.paid < r.amount)
      .sort((a, b) => a.date.localeCompare(b.date));
    return (
      <>
        <View style={s.hero}>
          <BalanceArt dark={dark} />
          <View style={s.between}>
            {tap(
              "Choose ledger",
              () => go("Family"),
              <>
                <Mark dark={dark} size={40} />
                <View style={[s.flex, { gap: space.xs }]}>
                  <Text
                    numberOfLines={1}
                    style={{ fontSize: 13, lineHeight: 16, color: "#303c46" }}
                  >
                    {displayName ? "Ledger · " : ""}
                    {active ? profile : book.name} ⌄
                  </Text>
                  {displayName ? (
                    <Text
                      sans
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
                      style={{
                        fontSize: 30,
                        lineHeight: 40,
                        color: "#19242c",
                        fontWeight: "700",
                      }}
                    >
                      {t("Hi, ", "नमस्ते, ") + displayName}
                    </Text>
                  ) : (
                    <Wordmark size={30} color="#19242c" />
                  )}
                </View>
              </>,
              [s.row, s.flex],
            )}
            {tap(
              "Appearance",
              () => theme(!dark),
              icon(dark ? Sun : Moon, "#19242c", "#ffffff80"),
            )}
            {tap(
              "Preferences",
              () => go("More"),
              icon(Settings2, "#19242c", "#ffffff80"),
            )}
          </View>
          <View
            style={{
              ...s.row,
              backgroundColor: dark ? midnight.background : "#203238",
              paddingHorizontal: 16,
              paddingVertical: 16,
              borderRadius: 20,
            }}
          >
            {tap(
              "Toggle balance",
              () => hide(!hidden),
              <>
                {text(
                  budgetFirst
                    ? t("Budget left", "बचा बजट")
                    : t("Total balance", "कुल बैलेंस"),
                  13,
                  false,
                  "#f2f4f6",
                )}
                {hidden ? (
                  <EyeOff size={16} color="white" />
                ) : (
                  <Eye size={16} color="white" />
                )}
              </>,
              [s.row, { minHeight: 40 }],
            )}
            <Reveal key={visible} style={s.flex}>
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                style={{
                  color: "white",
                  fontSize: 30,
                  fontWeight: "700",
                  textAlign: "right",
                  letterSpacing: -1,
                }}
              >
                {visible}
              </Text>
            </Reveal>
          </View>
        </View>
        <View style={s.row}>
          {(
            [
              [ArrowDownLeft, t("Income", "मासिक आय"), income],
              [ArrowUpRight, t("Expenses", "मासिक खर्च"), spent],
            ] as const
          ).map(([I, label, value], i) => (
            <View
              key={label}
              style={[
                s.row,
                s.flex,
                i === 1 && {
                  borderLeftWidth: 1,
                  borderColor: line,
                  paddingLeft: 16,
                },
              ]}
            >
              {icon(I, brand, tint, 32)}
              <View style={s.flex}>
                {text(
                  label +
                    " · " +
                    monthDate.toLocaleDateString(hi ? "hi-IN" : "en-IN", {
                      month: "short",
                    }),
                  12,
                  false,
                  sub,
                )}
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{ fontSize: 16, fontWeight: "700", color: ink }}
                >
                  {hidden ? "••••" : money(value)}
                </Text>
              </View>
            </View>
          ))}
        </View>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: dark ? card : "#e6eeee",
            borderRadius: 24,
          }}
        >
          {(["Scan", "Voice", "Type", "Ask"] as const).map((v, i) => {
            const Glyph = [ScanLine, Mic, QuickEntry, AskLedger][i]!;
            return tap(
              v,
              () => go(v),
              <>
                {i > 0 && (
                  <View
                    style={{
                      position: "absolute",
                      left: 0,
                      height: 16,
                      width: 1,
                      backgroundColor: dark ? line : "#c4d3d3",
                    }}
                  />
                )}
                <Glyph size={18} color={brand} />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{ fontSize: 13, fontWeight: "600", color: ink }}
                >
                  {tr(v)}
                </Text>
              </>,
              { ...s.row, flex: 1, minHeight: 48, justifyContent: "center" },
            );
          })}
        </View>
        {page === "Home" &&
          pending
            .filter((w) => w.bookId === book.id)
            .map((w) => (
              <View key={w.key}>
                {panel(
                  <>
                    {text(
                      hidden
                        ? tr(w.draft.kind)
                        : [
                            w.draft.name || tr(w.draft.kind),
                            w.price ? "₹" + w.price : "",
                          ]
                            .filter(Boolean)
                            .join(" · "),
                      16,
                      true,
                    )}
                    {link(t("Resume draft", "ड्राफ़्ट खोलें"), () => resume(w))}
                  </>,
                )}
              </View>
            ))}
        <View>
          <WeekLine
            point={point}
            select={setPoint}
            rows={records}
            hi={hi}
            dark={dark}
            hidden={hidden}
            period={barPeriod}
            set={(v) => {
              setPoint(null);
              setPeriod(v);
            }}
          />
        </View>
        {active && (
          <View
            style={{
              gap: 8,
              borderTopWidth: 1,
              borderColor: line,
              paddingTop: space.sm,
            }}
          >
            <View style={s.between}>
              {text(t("Monthly budget", "महीने का बजट"), 16, true)}
              {link(budget ? monthName : t("Set budget", "बजट बनाएँ"), edit)}
            </View>
            {!!budget && (
              <>
                <View
                  style={{
                    height: 8,
                    borderRadius: 8,
                    backgroundColor: tint,
                  }}
                >
                  <View
                    style={{
                      width: hidden
                        ? "0%"
                        : `${Math.min(100, (100 * spent) / budget)}%`,
                      height: 8,
                      borderRadius: 8,
                      backgroundColor: spent > budget ? "#eb616e" : brand,
                    }}
                  />
                </View>
                <View style={s.between}>
                  {text(
                    hidden ? "••••" : money(spent) + " / " + money(budget),
                    13,
                    true,
                  )}
                  {text(
                    hidden
                      ? "••••"
                      : money(Math.abs(budgetLeft)) +
                          (budgetLeft < 0 ? " over" : " left"),
                    13,
                    true,
                    budgetLeft < 0 ? "#dc4d5e" : sub,
                  )}
                </View>
              </>
            )}
          </View>
        )}
        {!!prefs.quick &&
          chips(picks, "", (name) =>
            start({ ...newItem(), name, category: name }),
          )}
        {(prefs.profiles.includes(1) || prefs.profiles.includes(2)) &&
          !upcoming.length &&
          navrow("Household", Calendar, "Daily trackers and monthly bills")}
        {due.map((r) => (
          <View key={r.subscription}>
            {navrow(
              "Review recurring " + r.kind.toLowerCase(),
              Clock,
              r.name +
                " · " +
                (hidden ? "••••" : money(r.amount)) +
                " · " +
                r.date,
              () => start(r),
            )}
          </View>
        ))}
        {upcoming[0] &&
          tap(
            "Household",
            () => go("Household"),
            <>
              {icon(Clock, brand, tint, 32)}
              <View style={s.flex}>
                <Text
                  numberOfLines={1}
                  style={{ fontSize: 15, fontWeight: "600", color: ink }}
                >
                  {upcoming[0].name}
                </Text>
                {text(
                  t("Due ", "देय ") +
                    new Date(upcoming[0].date + "T12:00:00").toLocaleDateString(
                      hi ? "hi-IN" : "en-IN",
                      { day: "numeric", month: "short", year: "numeric" },
                    ),
                  12,
                  false,
                  sub,
                )}
              </View>
              {text(
                hidden ? "••••" : money(upcoming[0].amount - upcoming[0].paid),
                15,
                true,
              )}
              <ChevronRight size={16} color={sub} />
            </>,
            s.row,
          )}
        <View style={{ gap: space.xs }}>
          {heading(
            prefs.goal === 2
              ? t("Largest this month", "बड़े खर्च")
              : t("Recent activity", "हाल के खर्च"),
            "Activity",
          )}
          {list(
            (prefs.goal === 2
              ? [...costs].sort((a, b) => b.amount - a.amount)
              : recent
            ).slice(0, 4),
          )}
        </View>
      </>
    );
  };
  function form() {
    const financial = transactions.includes(k),
      named = ["Account", "Category"].includes(k),
      readonly = !editAllowed(draft) && !!draft.id;
    return (
      <>
        {!draft.id && financial && (
          <View
            style={{
              flexDirection: "row",
              borderWidth: 1,
              borderColor: "#ffffff77",
              borderRadius: 32,
            }}
          >
            {transactions.map((v) =>
              tap(
                v,
                () =>
                  patch({
                    kind: v as Kind,
                    category: v === "Income" ? "Salary" : "Other",
                  }),
                text(tr(v), 13, true, v === k ? "#12392f" : "white"),
                {
                  flex: 1,
                  borderRadius: 32,
                  minHeight: 48,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: v === k ? "white" : "transparent",
                },
              ),
            )}
          </View>
        )}
        {!draft.id &&
          !financial &&
          chips(types[back] ?? [k], k, (v) => {
            patch({
              kind: v as Kind,
              category: v === "Income" ? "Salary" : "Other",
            });
          })}
        <View style={sheet}>
          {k !== "Category" && (
            <>
              <Text
                style={{ color: sub, textAlign: "left", fontWeight: "600" }}
              >
                {k === "Account"
                  ? "Opening balance"
                  : k === "Tracker"
                    ? "Daily rate"
                    : k === "Goal"
                      ? "Target"
                      : "Amount"}
              </Text>
              <View style={[s.row, { justifyContent: "flex-start" }]}>
                {text("₹", 34, true, brand)}
                <TextInput
                  accessibilityLabel="Amount in rupees"
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  placeholderTextColor={sub}
                  value={price}
                  onChangeText={(x) => {
                    amount(x);
                    error("");
                    ask(false);
                  }}
                  style={{
                    fontSize: 36,
                    fontWeight: "700",
                    color: ink,
                    maxWidth: "85%",
                    minWidth: 120,
                  }}
                />
              </View>
              {choices && (
                <View style={{ gap: space.xs }}>
                  {text(
                    t(
                      "Two amounts found. Choose what you paid or enter another amount.",
                      "दो रकम मिलीं। भुगतान की गई रकम चुनें या खुद भरें।",
                    ),
                    14,
                    true,
                    ink,
                  )}
                  {(
                    [
                      ["Grand total", "कुल बिल", choices.grand],
                      ["Cash to collect", "नकद देय", choices.cash],
                    ] as const
                  ).map(([en, hindi, value]) => {
                    const label = t(en, hindi) + " · " + money(value);
                    const selected = parseINR(price) === value;
                    return tap(
                      label,
                      () => {
                        amount(String(value / 100));
                        error("");
                        ask(false);
                      },
                      text(label, 15, true, selected ? "white" : ink),
                      {
                        padding: space.sm,
                        borderRadius: 16,
                        backgroundColor: selected
                          ? dark
                            ? "#505b71"
                            : ink
                          : tint,
                      },
                    );
                  })}
                </View>
              )}
            </>
          )}
          {field(
            k === "Transfer"
              ? "Transfer note"
              : k === "Split"
                ? "Bill name"
                : financial
                  ? "Description"
                  : k === "Lent" || k === "Borrowed"
                    ? "Person"
                    : "Name",
            draft.name,
            (name) => patch({ name }),
          )}
          {k === "Split" && (
            <>
              {field("Other people, separated by commas", people, names)}
              {text(
                "You paid the full amount. Shares are equal, with leftover paise assigned to you.",
                13,
                false,
                sub,
              )}
            </>
          )}
        </View>
        <View style={sheet}>
          {financial && k !== "Transfer" && (
            <>
              {text("Category", 15, true)}
              {chips(
                categories.filter((c) => c !== "Income"),
                draft.category,
                (category) => patch({ category }),
              )}
            </>
          )}
          {financial && (
            <>
              {text(k === "Transfer" ? "From account" : "Account", 15, true)}
              {chips(wallets, draft.from, (from) => patch({ from }))}
              {k === "Transfer" && (
                <>
                  {text("To account", 15, true)}
                  {chips(wallets, draft.to, (to) => patch({ to }))}
                </>
              )}
              {text("Payment method", 15, true)}
              {chips(
                ["Cash", "UPI", "Card", "Bank transfer"],
                draft.method,
                (method) => patch({ method }),
              )}
            </>
          )}
          {k === "Account" &&
            chips(
              ["Bank", "Credit card", "Wallet", "Savings", "Cash"],
              draft.method,
              (method) => patch({ method }),
            )}
          {k === "Category" && (
            <>
              {chips(Object.keys(symbols), draft.icon, (icon) =>
                patch({ icon: icon as Item["icon"] }),
              )}
              <View style={s.wrap}>
                {colors.map((c) =>
                  tap(
                    c,
                    () => patch({ color: c }),
                    icon(
                      draft.color === c ? Check : symbols[draft.icon] || Tag,
                      "white",
                      c,
                    ),
                  ),
                )}
              </View>
            </>
          )}
          {!named && (
            <>
              {text(
                k === "Bill" ? "Due date · YYYY-MM-DD" : "Date · YYYY-MM-DD",
                14,
                true,
              )}
              {field("Date", draft.date, (date) => patch({ date }))}
              {field(
                "Notes",
                draft.note,
                (note) => patch({ note }),
                false,
                true,
              )}
            </>
          )}
          {(k === "Bill" || k === "Expense" || k === "Income") && (
            <View style={s.between}>
              {text(
                k === "Bill" ? "Repeat monthly" : "Review again next month",
              )}
              <Switch
                value={draft.repeat}
                onValueChange={(repeat) => patch({ repeat })}
              />
            </View>
          )}
          {financial &&
            !draft.receipt &&
            link("Attach receipt", () => capture(false, true))}
          {!!draft.receipt && (
            <>
              {/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(
                draft.receipt,
              ) && (
                <Image
                  source={{ uri: draft.receipt }}
                  style={{ height: 144 }}
                  resizeMode="contain"
                />
              )}
              <View style={s.between}>
                {text("Save photo with entry")}
                <Switch value={thumb} onValueChange={keep} />
              </View>
            </>
          )}
          {!active &&
            text(
              "Shared ledger. Members can see this record, notes and any saved photo.",
              13,
              true,
              brand,
            )}
        </View>
        {readonly ? (
          text("Only the author or family owner can edit this record.")
        ) : (
          <>
            {draft.id &&
              link(confirm ? "Confirm removal" : "Remove record", () => {
                if (
                  named &&
                  records.some((x) =>
                    [x.from, x.to, x.category].includes(draft.name),
                  )
                )
                  return error("This is used by a transaction.");
                if (!confirm) {
                  ask(true);
                  return;
                }
                void persist(
                  { ...draft, removed: true, receipt: undefined, note: "" },
                  back,
                );
              })}
          </>
        )}
      </>
    );
  }
  function activity() {
    const filtered = records.filter(
      (r) =>
        (filter === "All" || filter === r.kind) &&
        (category === "All" || r.category === category) &&
        (wallet === "All" ||
          r.from === wallet ||
          (r.kind === "Transfer" && r.to === wallet)) &&
        r.date.startsWith(date) &&
        [r.name, r.note, r.category]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()) &&
        r.amount >= (parseINR(min) || 0) &&
        r.amount <= (parseINR(max) || Infinity),
    );
    const days = Array.from(new Set(filtered.map((r) => r.date)));
    return (
      <>
        <View style={{ gap: 16 }}>
          <View
            style={{
              ...s.row,
              backgroundColor: dark ? card : "#e2e9e9",
              borderRadius: 16,
              paddingHorizontal: 16,
            }}
          >
            <SearchGlass color={sub} />
            <TextInput
              accessibilityLabel="Search transactions"
              placeholder={t("Search transactions", "लेनदेन खोजें")}
              placeholderTextColor={sub}
              value={query}
              onChangeText={input}
              style={{ flex: 1, color: ink, height: 48, fontSize: 15 }}
            />
            {!!query && link(t("Clear", "हटाएँ"), () => input(""))}
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: "space-between",
              gap: 16,
            }}
          >
            {["All", ...transactions].map((v) =>
              tap(
                v,
                () => select(v),
                text(tr(v), 14, v === filter, v === filter ? ink : sub),
                {
                  paddingVertical: 8,
                  borderBottomWidth: 2,
                  borderColor: v === filter ? ink : "transparent",
                },
              ),
            )}
          </ScrollView>
          {!calendar &&
            (category !== "All" || date || min || max || wallet !== "All") &&
            link(
              [
                category !== "All" ? category : "",
                date,
                wallet !== "All" ? wallet : "",
                min || max ? "Amount" : "",
                t("Clear filters", "फ़िल्टर हटाएँ"),
              ]
                .filter(Boolean)
                .join(" · "),
              () => {
                filterDay("");
                filterCat("All");
                filterWallet("All");
                minimum("");
                maximum("");
              },
            )}
          {calendar && (
            <>
              {period}
              {grid(
                monthDate,
                (day) => filterDay(date === day ? "" : day),
                (day) => day === date,
                (day) => days.includes(day),
              )}
              {field("Date or month", date, filterDay)}
              {text("Account")}
              {chips(["All", ...wallets], wallet, filterWallet)}
              {text("Category")}
              {chips(["All", ...categories], category, filterCat)}
              {field("Minimum ₹", min, minimum, true)}
              {field("Maximum ₹", max, maximum, true)}
              {link("Clear filters", () => {
                filterDay("");
                minimum("");
                maximum("");
                filterCat("All");
                filterWallet("All");
                input("");
                select("All");
              })}
            </>
          )}
        </View>
        {days.length === 0 && text("No matching transactions.")}
        {days.map((day) => {
          const dayRows = filtered.filter((x) => x.date === day);
          return (
            <View key={day} style={{ gap: space.xs }}>
              <View style={s.between}>
                {text(
                  day === today()
                    ? t("Today", "आज")
                    : new Date(day + "T12:00:00").toLocaleDateString(
                        hi ? "hi-IN" : "en-IN",
                        {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                          ...(day.slice(0, 4) !== today().slice(0, 4)
                            ? { year: "numeric" }
                            : {}),
                        },
                      ),
                  14,
                  true,
                  sub,
                )}
                {text(
                  hidden
                    ? "••••"
                    : t("Spent ", "खर्च ") +
                        money(sum(dayRows.filter(spending))),
                  13,
                  true,
                  sub,
                )}
              </View>
              {dayRows.map((r) => (
                <View
                  key={r.id}
                  style={{
                    paddingVertical: 8,
                    borderBottomWidth: 1,
                    borderColor: line,
                  }}
                >
                  {row(r)}
                </View>
              ))}
            </View>
          );
        })}
      </>
    );
  }
  function grid(
    d: Date,
    press: (v: string) => void,
    selected: (v: string) => boolean,
    dot?: (v: string) => boolean,
  ) {
    const first = new Date(d.getFullYear(), d.getMonth(), 1).getDay(),
      n = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    return panel(
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {["S", "M", "T", "W", "T", "F", "S"].map((v, i) => (
          <View key={i} style={s.day}>
            {text(v, 12, true, sub)}
          </View>
        ))}
        {Array.from({ length: n + first }, (_, i) => {
          const day = i - first + 1,
            key = dateKey(new Date(d.getFullYear(), d.getMonth(), day));
          return i < first ? (
            <View key={i} style={s.day} />
          ) : (
            tap(
              key,
              () => press(key),
              <>
                {text(day, 14, true, selected(key) ? "white" : ink)}
                {dot?.(key) && (
                  <View
                    style={{
                      width: 4,
                      height: 4,
                      borderRadius: 3,
                      backgroundColor: "#14c9a3",
                    }}
                  />
                )}
              </>,
              [
                s.day,
                {
                  backgroundColor: selected(key)
                    ? dark
                      ? "#505b71"
                      : ink
                    : card,
                },
              ],
            )
          );
        })}
      </View>,
    );
  }
  function insights() {
    const trend = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(
        monthDate.getFullYear(),
        monthDate.getMonth() - 5 + i,
        1,
      );
      const prefix = dateKey(d).slice(0, 7);
      return {
        label: d.toLocaleDateString(hi ? "hi-IN" : "en-IN", { month: "short" }),
        amount: sum(
          records.filter((r) => r.date.startsWith(prefix) && spending(r)),
        ),
      };
    });
    const peak = Math.max(1, ...trend.map((v) => v.amount));
    return (
      <>
        <SpendingBars
          period={barPeriod}
          point={point}
          select={setPoint}
          set={(period) => {
            setPoint(null);
            setPeriod(period);
          }}
          rows={records}
          hi={hi}
          dark={dark}
          hidden={hidden}
        />
        <View
          style={{
            borderTopWidth: 1,
            borderColor: line,
            paddingTop: 8,
            gap: 16,
          }}
        >
          {period}
          <View style={s.between}>
            {text(t("Monthly spend", "महीने का खर्च"), 18, true)}
            {text(hidden ? "••••" : money(spent), 20, true)}
          </View>
          {!!spent && !hidden && (
            <Reveal
              key={month}
              style={{
                flexDirection: "row",
                gap: 3,
                height: 12,
                overflow: "hidden",
                borderRadius: 8,
              }}
            >
              {groups
                .filter((g) => g.value > 0)
                .map((g) => (
                  <View
                    key={g.name}
                    style={{
                      backgroundColor: g.color,
                      flex: g.value,
                      minWidth: 3,
                      borderRadius: 3,
                    }}
                  />
                ))}
            </Reveal>
          )}
          {groups.map((g) =>
            tap(
              g.name,
              () => {
                filterCat(g.name);
                filterDay(month);
                select("All");
                input("");
                filterWallet("All");
                minimum("");
                maximum("");
                showCalendar(false);
                positions.current.Activity = 0;
                go("Activity");
              },
              <>
                <View
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: g.color,
                  }}
                />
                <View style={s.flex}>{text(g.name, 15, true)}</View>
                {!hidden &&
                  text(
                    (spent ? (100 * g.value) / spent : 0).toFixed(1) + "%",
                    13,
                    false,
                    sub,
                  )}
                {text(hidden ? "••••" : money(g.value), 15, true)}
                <ChevronRight color={sub} size={16} />
              </>,
              [s.row, { minHeight: 40 }],
            ),
          )}
          {!spent && text("No purchases this month.")}
          <View
            style={{
              ...s.row,
              borderTopWidth: 1,
              borderBottomWidth: 1,
              borderColor: line,
              paddingVertical: 16,
            }}
          >
            <View style={s.flex}>
              {text(t("Income", "आय"), 13, false, sub)}
              {text(hidden ? "••••" : money(income), 18, true)}
            </View>
            <View
              style={{
                ...s.flex,
                borderLeftWidth: 1,
                borderColor: line,
                paddingLeft: 16,
              }}
            >
              {text(t("Net cash flow", "शुद्ध नकदी"), 13, false, sub)}
              {text(hidden ? "••••" : money(income - spent), 18, true, brand)}
            </View>
          </View>
        </View>
        <View style={{ gap: 16 }}>
          {text("Six-month spending", 16, true)}
          <View style={[s.between, { alignItems: "flex-end" }]}>
            {trend.map((v, i) =>
              tap(
                v.label,
                () => monthOffset(offset + i - 5),
                <>
                  <View
                    style={{
                      width: 22,
                      backgroundColor: dark
                        ? i === 5
                          ? accent
                          : midnight.fog
                        : i === 5
                          ? "#5b7876"
                          : "#bdcfcb",
                      height: hidden ? 3 : Math.max(3, (90 * v.amount) / peak),
                      borderRadius: 6,
                    }}
                  />
                  {text(v.label, 12, true, sub)}
                </>,
                { flex: 1, alignItems: "center", gap: space.xs },
              ),
            )}
          </View>
        </View>
        {navrow("Ask", AskLedger, "Explore your spending")}
      </>
    );
  }
  function tools() {
    const group = types[page]!;
    const relevant = ordered.filter((r) => group.includes(r.kind));
    return (
      <>
        {primary("Add " + group[0]!.toLowerCase(), () =>
          start(newItem(group[0])),
        )}
        {page === "Wallets" &&
          panel(
            <>
              {wallets.map((w) => (
                <View key={w} style={s.between}>
                  {text(w, 16, true)}
                  {text(money(balance(rows, w)), 17, true, brand)}
                </View>
              ))}
            </>,
          )}
        {page === "Household" && period}
        {page === "Udhaar" &&
          text(answer("udhaar", rows, budget), 15, true, brand)}
        {relevant.map((r) => {
          const tracker = r.kind === "Tracker",
            split = r.kind === "Split",
            named = ["Category", "Account"].includes(r.kind);
          const paid = r.paid >= owed(r),
            days = r.days.filter((x) => x.startsWith(month));
          const can = editAllowed(r);
          return (
            <View key={r.id}>
              {panel(
                <>
                  <View style={s.row}>
                    {icon(
                      r.kind === "Category"
                        ? symbols[r.icon] || Tag
                        : r.kind === "Account"
                          ? Wallet
                          : r.kind === "Tracker"
                            ? Calendar
                            : r.kind === "Bill"
                              ? Receipt
                              : r.kind === "Goal"
                                ? Savings
                                : r.kind === "Split"
                                  ? Split
                                  : HandCoins,
                      r.kind === "Category" ? r.color : brand,
                    )}
                    <View style={s.flex}>
                      {text(r.name, 17, true)}
                      {text(
                        r.kind + (named ? "" : " · " + r.date),
                        13,
                        false,
                        sub,
                      )}
                    </View>
                    {r.kind !== "Category" && text(money(r.amount), 16, true)}
                    {can && link("Edit", () => start(r))}
                  </View>
                  {tracker ? (
                    <>
                      {text(
                        days.length +
                          (days.length === 1 ? " day · " : " days · ") +
                          money(days.length * r.amount),
                        16,
                        true,
                      )}
                      {grid(
                        monthDate,
                        (d) => {
                          if (can && d <= today())
                            void persist(
                              {
                                ...r,
                                days: r.days.includes(d)
                                  ? r.days.filter((v) => v !== d)
                                  : [...r.days, d],
                              },
                              page,
                            );
                        },
                        (d) => r.days.includes(d),
                      )}
                    </>
                  ) : (
                    !named && (
                      <>
                        {split &&
                          text(
                            r.people.join(", ") +
                              " · " +
                              money(
                                Math.floor(r.amount / (r.people.length + 1)),
                              ) +
                              " each",
                          )}
                        {text(
                          paid
                            ? r.kind === "Goal"
                              ? "Goal reached"
                              : "Settled"
                            : money(owed(r) - r.paid) +
                                (r.kind === "Goal" ? " to go" : " outstanding"),
                          15,
                          true,
                          brand,
                        )}
                        {r.kind === "Goal" && r.amount > 0 && !hidden && (
                          <Reveal key={r.paid} style={{ gap: 8 }}>
                            <View
                              style={{
                                height: 16,
                                borderRadius: 8,
                                backgroundColor: tint,
                                overflow: "hidden",
                              }}
                            >
                              <View
                                style={{
                                  height: 16,
                                  borderRadius: 8,
                                  backgroundColor: dark
                                    ? midnight.sand
                                    : "#219571",
                                  width: `${Math.min(100, (100 * r.paid) / r.amount)}%`,
                                }}
                              />
                            </View>
                            <View style={s.between}>
                              {text(
                                money(r.paid) + t(" saved", " बचत"),
                                13,
                                true,
                                sub,
                              )}
                              {text(
                                Math.floor((100 * r.paid) / r.amount) + "%",
                                13,
                                true,
                                brand,
                              )}
                            </View>
                          </Reveal>
                        )}
                        {can && !paid && (
                          <>
                            {link(
                              r.kind === "Goal"
                                ? "Add savings"
                                : r.kind === "Bill"
                                  ? "Mark paid"
                                  : "Record repayment",
                              () => {
                                set(r);
                                amount("");
                                identify(draftId());
                                names("");
                                keep(!!r.receipt);
                                showChoices(undefined);
                                baseline.current = JSON.stringify([
                                  r,
                                  "",
                                  "",
                                  !!r.receipt,
                                ]);
                                setBack(page);
                                go("Payment");
                              },
                            )}
                          </>
                        )}
                      </>
                    )
                  )}
                </>,
              )}
            </View>
          );
        })}
        {text(
          "Trackers, goals, bills and IOUs are reminders. Log actual money movements in Add. Split purchases already count as expenses.",
          13,
          false,
          sub,
        )}
      </>
    );
  }
  function payment() {
    return (
      <>
        {text(draft.name, 20, true)}
        {text("Remaining " + money(owed(draft) - draft.paid))}
        {field("Amount paid", price, amount, true)}
        {link("Use remaining amount", () =>
          amount(String((owed(draft) - draft.paid) / 100)),
        )}
        {primary("Confirm payment", () => {
          const n = parseINR(price);
          if (!n || n > owed(draft) - draft.paid)
            return error("Check the payment amount.");
          const r = { ...draft, paid: draft.paid + n };
          if (r.kind === "Bill" && r.paid === r.amount && r.repeat) {
            const d = new Date(r.date + "T12:00:00"),
              day = r.billingDay || d.getDate();
            r.billingDay = day;
            d.setDate(1);
            d.setMonth(d.getMonth() + 1);
            d.setDate(
              Math.min(
                day,
                new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(),
              ),
            );
            r.date = dateKey(d);
            r.paid = 0;
          }
          void persist(r, back);
        })}
      </>
    );
  }
  function capture(camera: boolean, attach = false) {
    return task(
      "Reading your receipt…",
      async () => {
        const data = await scan(camera, attach);
        if (!data) return;
        if (attach) {
          if (!data.photo)
            return error(
              "Could not prepare the attachment. Try another photo.",
            );
          patch({ receipt: data.photo });
          keep(true);
          return;
        }
        start({ ...receipt(data.text), receipt: data.photo }, "Home");
        if (!data.photo)
          error("Could not prepare the attachment. Review the extracted text.");
      },
      "Check camera access in Settings or choose an image. You can also paste receipt text.",
    );
  }
  function smart() {
    const isScan = page === "Scan",
      isAsk = page === "Ask";
    return (
      <>
        {isScan ? (
          <>
            {text(
              "Scan a printed English receipt. Check the total and details before saving. Photos stay local unless you save them with a synced entry.",
              15,
              false,
              sub,
            )}
            {primary("Take photo", () => capture(true))}
            {link("Choose receipt image", () => capture(false))}
          </>
        ) : isAsk ? (
          <>
            {icon(AskLedger, brand, tint, 56)}
            {text("Ask Ledger", 26, true)}
            {text(
              "Answers use your recorded entries and local category predictions.",
              14,
              false,
              sub,
            )}
            {chips(
              [
                "Biggest category",
                "Total last month",
                "Budget left",
                "Income",
                "Udhaar",
              ],
              command,
              (v) => {
                phrase(v);
                say(answer(v, rows, budget));
              },
            )}
          </>
        ) : (
          <>
            {text(
              "Try “250 groceries”, “Yesterday 150 petrol” or “Salary 50000”. Enter one purchase at a time.",
              15,
              false,
              sub,
            )}
            {page === "Voice" && (
              <>
                {text(
                  "Your device may process speech online. You can also type below.",
                  14,
                  false,
                  sub,
                )}
                {primary("Start listening", () =>
                  task(
                    "Listening…",
                    async () => phrase(await speak(hi)),
                    "Voice unavailable. Check microphone permissions or type the entry.",
                  ),
                )}
              </>
            )}
          </>
        )}
        {field(
          isScan
            ? "Receipt text"
            : isAsk
              ? "Ask about spending"
              : "Type an entry",
          command,
          phrase,
          false,
          true,
        )}
        {primary(isAsk ? "Ask Ledger" : "Review entry", () => {
          if (!command.trim()) return error("Enter text first.");
          if (isAsk) return say(answer(command, rows, budget));
          const item = isScan ? receipt(command) : interpret(command, records);
          if (!item) return error("Include one amount and a description.");
          start(item, "Home");
        })}
        {!!reply && panel(text(reply, 18, true, brand))}
      </>
    );
  }
  function family() {
    return (
      <>
        {text("Select a ledger", 18, true)}
        {source.books.map((b) =>
          link(b.name + (b.id === book.id ? " ✓" : ""), () => open(b)),
        )}
        {!source.user ? (
          text("Sign in from More to share a separate family ledger.")
        ) : (
          <>
            {text("Your account ID", 15, true)}
            <Text selectable style={{ color: brand }}>
              {source.user}
            </Text>
            {text(
              "Share your ID with the family owner. Refresh from cloud in More after being added.",
              14,
              false,
              sub,
            )}
            {!source.books.some((b) => b.owner && b.name === "Family") &&
              primary("Create family ledger", () =>
                task("Creating…", async () => {
                  const b = await source.create!();
                  choose(b);
                  update([]);
                  resetBook();
                  go("Home");
                }),
              )}
            {book.owner &&
              !active &&
              panel(
                <>
                  {text("Family members", 18, true)}
                  {text(
                    "Members see every family record and can edit their own entries. Your personal ledger stays separate.",
                    14,
                    false,
                    sub,
                  )}
                  {field("Member account ID", invite, member)}
                  {primary("Grant family access", () =>
                    task(
                      "Saving…",
                      async () => {
                        const id = invite.trim().toLowerCase();
                        if (!/^[a-f\d-]{36}$/.test(id) || id === source.user)
                          return error("Enter another person’s account ID.");
                        await source.member!(book.id, id, false);
                        book.members.push(id);
                        member("");
                      },
                      "Check the member ID or existing membership.",
                    ),
                  )}
                  {book.members.map((id) => (
                    <View key={id}>
                      {text(id, 13)}
                      {link("Remove member", () =>
                        task("Removing…", async () => {
                          await source.member!(book.id, id, true);
                          book.members = book.members.filter((v) => v !== id);
                        }),
                      )}
                    </View>
                  ))}
                </>,
              )}
          </>
        )}
      </>
    );
  }
  function more() {
    return (
      <>
        {panel(
          <>
            {text(t("Preferences", "पसंद"), 18, true)}
            <View style={{ gap: 8 }}>
              {text(
                t("Display name on this device", "इस डिवाइस पर नाम"),
                14,
                true,
              )}
              <TextInput
                accessibilityLabel="Display name"
                placeholder={accountName || t("Your name", "आपका नाम")}
                placeholderTextColor={sub}
                maxLength={32}
                value={nickname}
                onChangeText={(v) => {
                  rename(v);
                  try {
                    session?.write("displayName", v.trim());
                  } catch {
                    error(t("Could not save your name.", "नाम सेव नहीं हुआ।"));
                  }
                }}
                style={{
                  backgroundColor: bg,
                  color: ink,
                  borderRadius: 16,
                  paddingHorizontal: 16,
                  minHeight: 48,
                  fontSize: 16,
                }}
              />
            </View>
            {navrow(
              t("Edit preferences", "पसंद बदलें"),
              SlidersHorizontal,
              profile,
              edit,
            )}
            {navrow(
              hi ? "English" : "हिन्दी",
              Languages,
              hi ? "भाषा बदलें" : "Change language",
              changeLanguage,
            )}
            {navrow(
              "Appearance",
              dark ? Sun : Moon,
              dark ? "Switch to light" : "Switch to dark",
              () => theme(!dark),
            )}
          </>,
        )}
        {panel(
          <>
            {text(t("Money tools", "वित्तीय साधन"), 18, true)}
            {navrow("Wallets", Wallet, "Balances and opening amounts")}
            {navrow("Categories", Tag, "Labels, icons and colours")}
            {navrow("Household", Calendar, "Monthly bills and daily trackers")}
            {navrow("Udhaar", HandCoins, "Loans, repayments and splits")}
            {navrow("Goals", Savings, "Savings progress")}
            {navrow("Family", Users, "Private and shared ledgers")}
            {navrow("Ask", AskLedger, "Spending assistant")}
          </>,
        )}
        {settings &&
          panel(
            <>
              {text(t("Account", "खाता"), 18, true)}
              {settings}
            </>,
          )}
      </>
    );
  }
  if (!ready) return <Launch />;
  const isTab = pages.includes(page);
  const warm = page === "Home" || page === "Insights";
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }}>
      {page !== "Home" && !flat && <ThemeBackdrop dark={dark} />}
      {page !== "Home" && (
        <View
          style={[
            s.row,
            { paddingHorizontal: space.md, paddingVertical: flat ? 16 : 24 },
          ]}
        >
          {!isTab || page === "Add"
            ? tap("Back", previous, icon(ArrowLeft, "white", "#ffffff30"))
            : null}
          {text(
            page === "Add"
              ? draft.id
                ? "Edit " + draft.kind.toLowerCase()
                : tr("Add") + " " + tr(k).toLowerCase()
              : page === "More"
                ? t("Settings", "सेटिंग्स")
                : tr(page),
            flat ? 22 : 24,
            true,
            flat ? ink : "white",
          )}
          {flat && <View style={{ flex: 1 }} />}
          {flat &&
            tap(
              "Appearance",
              () => theme(!dark),
              icon(dark ? Sun : Moon, ink, tint, 40),
            )}
          {page === "Activity" &&
            tap(
              calendar ? "Show list" : "Calendar & filters",
              () => showCalendar(!calendar),
              icon(
                SlidersHorizontal,
                calendar ? bg : ink,
                calendar ? ink : tint,
                40,
              ),
            )}
        </View>
      )}
      {storageError &&
        text(t("Could not save progress on this device.", "प्रगति सेव नहीं हुई।"))}
      {prompt && (
        <Modal
          transparent
          visible
          animationType="slide"
          onRequestClose={() => showPrompt(false)}
        >
          <View
            style={{
              flex: 1,
              justifyContent: "flex-end",
              backgroundColor: "#15172c66",
            }}
          >
            <SafeAreaView style={{ ...sheet, padding: space.md }}>
              {text(t("Save your progress?", "ड्राफ़्ट सेव करें?"), 20, true)}
              {text(
                t(
                  "Drafts stay on this device and don't affect balances.",
                  "ड्राफ़्ट सिर्फ़ इस डिवाइस पर रहते हैं।",
                ),
              )}
              {storageError &&
                text(
                  t(
                    "Save failed. Keep editing or free up space.",
                    "सेव नहीं हुआ।",
                  ),
                )}
              {primary(t("Save draft", "ड्राफ़्ट सेव करें"), () => leave(true))}
              {link(t("Keep editing", "लिखना जारी रखें"), () =>
                showPrompt(false),
              )}
              {link(t("Discard", "हटाएँ"), () => leave())}
            </SafeAreaView>
          </View>
        </Modal>
      )}
      {!!busy && (
        <View style={{ padding: space.xs }}>
          {text(busy, 14, true, flat || page === "Home" ? ink : "white")}
        </View>
      )}
      {!!err && (
        <View
          accessibilityRole="alert"
          style={{
            backgroundColor: card,
            paddingHorizontal: space.sm,
            paddingVertical: space.xs,
          }}
        >
          {text(err, 14, true, dark ? "#ff9393" : "#b22940")}
        </View>
      )}
      <ScrollView
        key={page}
        ref={scroll}
        onScroll={trackScroll}
        onScrollEndDrag={trackScroll}
        onMomentumScrollEnd={trackScroll}
        scrollEventThrottle={16}
        onContentSizeChange={restoreScroll}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: page === "Add" ? space.sm : space.md,
          paddingTop: page === "Home" ? 0 : space.xs,
          gap: space.sm,
          paddingBottom: space.md,
        }}
      >
        <Reveal
          key={page}
          style={
            warm || page === "More" || page === "Activity" || page === "Add"
              ? { gap: page === "Home" ? space.lg : space.sm }
              : sheet
          }
        >
          {page === "Home"
            ? home()
            : page === "Activity"
              ? activity()
              : page === "Add"
                ? form()
                : page === "Insights"
                  ? insights()
                  : page === "More"
                    ? more()
                    : page === "Payment"
                      ? payment()
                      : page === "Family"
                        ? family()
                        : types[page]
                          ? tools()
                          : smart()}
        </Reveal>
      </ScrollView>
      {page === "Add" && (!draft.id || editAllowed(draft)) && (
        <View
          style={{
            paddingHorizontal: space.sm,
            paddingVertical: space.sm,
            backgroundColor: card,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
          }}
        >
          {" "}
          {primary(
            confirm
              ? "Confirm save"
              : draft.id
                ? "Save changes"
                : k === "Expense"
                  ? t("Save expense", "खर्च सेव करें")
                  : "Save " + k.toLowerCase(),
            save,
          )}
        </View>
      )}
      {isTab && page !== "Add" && (
        <View
          style={[
            s.between,
            {
              paddingVertical: space.xs,
              paddingHorizontal: space.xs,
              marginHorizontal: 16,
              marginBottom: 8,
              borderRadius: 40,
              borderWidth: 1,
              borderColor: line,
              shadowColor: "#12392f",
              shadowOpacity: 0.08,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 4 },
              elevation: 4,
              backgroundColor: card,
            },
          ]}
        >
          {pages.map((name, i) => {
            const I = navIcons[i]!,
              color = page === name ? ink : sub;
            return tap(
              tr(name),
              () => {
                if (i === 2) start();
                else {
                  go(name);
                }
              },
              i === 2 ? (
                icon(
                  Plus,
                  dark ? midnight.background : "white",
                  dark ? accent : ink,
                  48,
                )
              ) : (
                <>
                  <I size={24} active={page === name} color={color} />
                  {text(tr(name), 11, true, color)}
                </>
              ),
              {
                alignItems: "center",
                justifyContent: "center",
                height: 48,
                flex: 1,
                borderRadius: 24,
                backgroundColor: page === name ? tint : "transparent",
              },
            );
          })}
        </View>
      )}
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: "row", gap: space.xs, alignItems: "center" },
  between: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: space.xs,
    alignItems: "center",
  },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: space.xs },
  primary: {
    backgroundColor: "#365f61",
    padding: space.sm,
    minHeight: space.action,
    justifyContent: "center",
    borderRadius: 32,
    alignItems: "center",
  },
  hero: {
    marginHorizontal: -space.md,
    padding: space.md,
    gap: space.md,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: "hidden",
  },
  day: {
    width: "14.28%",
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
  },
});
