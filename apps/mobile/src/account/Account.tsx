import { Launch } from "../design/Launch";
import { Session, workspace, useAndroidBack } from "../storage/session";
import { useMemo } from "react";
import { Privacy } from "./Privacy";
import { Text, TextInput, Wordmark } from "../design/Typography";
import { useContext } from "react";
import { surface, PreviewStart } from "../design/Surface";
import { ThemeBackdrop } from "../finance/Spending";
import { space } from "../design/grid";
import { Mark } from "../design/Mark";
import { useState, useEffect } from "react";
import { AppState, Platform, ScrollView, Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import HomeScreen from "../features/home/HomeScreen";
import { loadAccount, type connect, type Store } from "./cloud";

export default function Account({
  client,
  guest,
  storage,
  task = "preview",
  sampleName = "",
}: {
  client: ReturnType<typeof connect>;
  guest: Store;
  storage?: Parameters<typeof workspace>[0];
  task?: string;
  sampleName?: string;
}) {
  const [accountName, setAccountName] = useState(sampleName);
  const [user, setUser] = useState<string | null | undefined>(
    client ? undefined : null,
  );
  const session = useMemo(
    () =>
      storage && user !== undefined
        ? workspace(storage, task, user ?? "guest")
        : undefined,
    [storage, task, user],
  );
  const [loaded, setStore] = useState<{ owner: string; data: Store }>();
  const store = loaded && loaded.owner === user ? loaded.data : undefined;
  const [revision, refresh] = useState(0);
  const [failed, fail] = useState(false);
  const preview = useContext(PreviewStart);
  const [form, show] = useState(preview === "Sign in" || preview === "Sign up");
  const [signup, register] = useState(preview === "Sign up");
  const [email, address] = useState("");
  const [password, secret] = useState("");
  const [message, notify] = useState("");
  const [busy, wait] = useState(false);
  useAndroidBack(form, () => {
    if (!busy) {
      secret("");
      notify("");
      if (signup) register(false);
      else show(false);
    }
    return true;
  });
  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      const meta = session?.user.user_metadata;
      const name = [meta?.display_name, meta?.full_name, meta?.name].find(
        (v) => typeof v === "string" && v.trim(),
      );
      setAccountName(name?.trim() ?? "");
      setUser(session?.user.id ?? null);
      if (session) {
        show(false);
        secret("");
        notify("");
      }
    });
    const sub =
      Platform.OS === "web"
        ? null
        : AppState.addEventListener("change", (s) =>
            s === "active"
              ? client.auth.startAutoRefresh()
              : client.auth.stopAutoRefresh(),
          );
    return () => {
      data.subscription.unsubscribe();
      sub?.remove();
    };
  }, [client]);
  useEffect(() => {
    if (!client || !user) {
      setStore(undefined);
      return;
    }
    let active = true;
    fail(false);
    loadAccount(client, user)
      .then((s) => {
        if (active) setStore({ owner: user, data: s });
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [client, user, revision]);
  async function submit() {
    if (!client || busy) return;
    wait(true);
    notify("");
    try {
      const args = { email: email.trim(), password };
      const result = signup
        ? await client.auth.signUp(args)
        : await client.auth.signInWithPassword(args);
      if (result.error) notify(result.error.message);
      else if (!result.data.session) {
        notify("Check your inbox to confirm your email, then sign in.");
        register(false);
        secret("");
      }
    } catch {
      notify("Connection failed. Please retry.");
    } finally {
      wait(false);
    }
  }
  async function logout() {
    if (!client) return;
    const { error } = await client.auth.signOut({ scope: "local" });
    if (error) notify("Sign out failed. Check your connection.");
    else {
      session?.clear();
      setStore(undefined);
      address("");
      notify("");
      fail(false);
    }
  }
  const link = (label: string, fn: () => void) => (
    <Pressable
      accessibilityRole="button"
      onPress={fn}
      style={{ padding: space.xs }}
    >
      <Text
        style={{ color: "#365f61", textAlign: "center", fontWeight: "700" }}
      >
        {label}
      </Text>
    </Pressable>
  );
  async function removeAccount(currentPassword: string) {
    if (!client || !user) throw Error("Sign in required");
    const { data, error } = await client.functions.invoke("delete-account", {
      body: { confirm: "DELETE", password: currentPassword },
    });
    if (error || data?.deleted !== true) throw Error("Deletion failed");
    session?.clear();
    setStore(undefined);
    setUser(null);
    secret("");
    address("");
    show(false);
    fail(false);
    await client.auth.signOut({ scope: "local" });
  }
  const privacy = (
    <Privacy
      key={user || "guest"}
      remove={user && client ? removeAccount : undefined}
    />
  );
  const status = message ? (
    <Text accessibilityRole="alert" style={{ color: "#943528" }}>
      {message}
    </Text>
  ) : null;
  if (!form && (user === undefined || (user && !store && !failed)))
    return <Launch />;
  if (form || (user && !store))
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#f0f5ef" }}>
        <ThemeBackdrop dark={false} />
        <ScrollView
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={{
            padding: space.md,
            gap: space.sm,
            flexGrow: 1,
            justifyContent: "center",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              gap: 8,
              justifyContent: "center",
              alignItems: "center",
              paddingBottom: 16,
            }}
          >
            <Mark />
            <Wordmark />
          </View>
          <View style={surface.sheet}>
            <Text style={surface.heading}>
              {form
                ? signup
                  ? "Create your account"
                  : "Sign in to Ledger"
                : "Unable to load your ledger"}
            </Text>
            {form ? (
              <>
                <Text style={surface.hint}>
                  Your preferences and expenses are saved to your account. Guest
                  entries stay separate.
                </Text>
                <TextInput
                  editable={!preview}
                  style={surface.input}
                  placeholder="Email"
                  accessibilityLabel="Email"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={address}
                />
                <TextInput
                  editable={!preview}
                  style={surface.input}
                  secureTextEntry
                  accessibilityLabel="Password"
                  placeholder="Password"
                  value={password}
                  onChangeText={secret}
                />
                {preview && (
                  <Text style={surface.hint}>
                    Preview only · Use My Ledger for real accounts.
                  </Text>
                )}
                {status}
                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={
                    preview
                      ? () => {
                          show(false);
                          register(false);
                        }
                      : submit
                  }
                  style={{
                    ...surface.action,
                  }}
                >
                  <Text
                    style={{
                      color: "white",
                      textAlign: "center",
                      fontWeight: "700",
                    }}
                  >
                    {preview
                      ? "Continue as guest"
                      : busy
                        ? "Please wait…"
                        : signup
                          ? "Create account"
                          : "Sign in"}
                  </Text>
                </Pressable>
                {link(
                  signup ? "Already registered? Sign in" : "Create an account",
                  () => {
                    register(!signup);
                    notify("");
                  },
                )}
                {privacy}
                {link("Back to guest mode", () => {
                  secret("");
                  notify("");
                  show(false);
                })}
              </>
            ) : failed ? (
              <>
                {status}
                {privacy}
                {link("Retry", () => refresh((n) => n + 1))}
                {link("Sign out", logout)}
              </>
            ) : null}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  return (
    <Session.Provider value={session}>
      <HomeScreen
        key={user ?? "guest"}
        store={user ? store! : guest}
        account={
          <View>
            {privacy}
            {client || preview ? (
              <View>
                {status}
                {user ? (
                  <>
                    {link("Refresh from cloud", () => {
                      setStore(undefined);
                      refresh((n) => n + 1);
                    })}
                    {link("Sign out", logout)}
                  </>
                ) : (
                  link("Sign in or create account", () => show(true))
                )}
              </View>
            ) : null}
          </View>
        }
        accountName={user || sampleName ? accountName : ""}
        signedIn={!!user}
      />
    </Session.Provider>
  );
}
