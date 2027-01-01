import { useState } from "react";
import {
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text, TextInput } from "../design/Typography";
import { surface } from "../design/Surface";
const docs = "https://github.com/Jalaj1973/Legder/blob/main/docs/";
export function Privacy({
  remove,
}: {
  remove?: (password: string) => Promise<void>;
}) {
  const [open, show] = useState(false),
    [confirm, ask] = useState(false),
    [password, set] = useState(""),
    [busy, wait] = useState(false),
    [message, note] = useState("");
  function close() {
    if (busy) return;
    set("");
    ask(false);
    if (!confirm) show(false);
    note("");
  }
  const button = (title: string, press: () => void, danger = false) => (
    <Pressable
      disabled={busy}
      accessibilityRole="button"
      onPress={press}
      style={{
        minHeight: 48,
        justifyContent: "center",
        padding: 8,
        borderRadius: 16,
        backgroundColor: danger ? "#99243d" : "#fff1e8",
      }}
    >
      <Text
        style={{
          fontSize: 16,
          fontWeight: "700",
          textAlign: "center",
          color: danger ? "white" : "#822446",
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
  async function erase() {
    if (!remove || busy || !password) return;
    wait(true);
    note("");
    try {
      await remove(password);
      show(false);
      ask(false);
    } catch {
      note(
        "Deletion could not be confirmed. Check your password and connection, or contact support.",
      );
    } finally {
      set("");
      wait(false);
    }
  }
  const visit = (file: string) =>
    Linking.openURL(docs + file + ".md").catch(() =>
      note("Contact storagejalaj11@gmail.com for help."),
    );
  return (
    <View>
      {button("Privacy & security", () => show(true))}
      {open && (
        <Modal visible onRequestClose={close} animationType="slide">
          <SafeAreaView style={{ flex: 1, backgroundColor: "#fff8f4" }}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets
              contentContainerStyle={{ padding: 24, gap: 16 }}
            >
              <Text style={surface.heading}>
                {confirm ? "Delete account" : "Privacy & security"}
              </Text>
              {confirm ? (
                <>
                  <Text style={surface.hint}>
                    This permanently deletes your account, preferences,
                    receipts, entries and every ledger you own, including other
                    members’ entries in those ledgers. Your contributions to
                    other ledgers are also deleted. Guest data stays on this
                    device. This cannot be undone.
                  </Text>
                  <TextInput
                    accessibilityLabel="Current password"
                    placeholder="Current password"
                    secureTextEntry
                    autoCapitalize="none"
                    editable={!busy}
                    style={surface.input}
                    value={password}
                    onChangeText={set}
                  />
                  {button(
                    busy ? "Deleting…" : "Permanently delete account",
                    () =>
                      password ? erase() : note("Enter your current password."),
                    true,
                  )}
                </>
              ) : (
                <>
                  <Text style={surface.hint}>
                    Guest entries stay on this device. Signing in syncs account
                    preferences, transactions and saved photos with Supabase.
                    Family ledger members can see shared entries and
                    attachments.
                  </Text>
                  <Text style={surface.hint}>
                    Unfinished entries are saved locally as encrypted drafts on
                    Android. Signing out clears account drafts on this device.
                  </Text>
                  <Text style={surface.hint}>
                    Receipt text is read locally. Camera access is optional.
                    Choose an image or type instead. Voice entry uses the
                    microphone only when you start listening. Your speech
                    provider may process audio online.
                  </Text>
                  {Platform.OS !== "web" &&
                    button("Manage device permissions", () =>
                      Linking.openSettings().catch(() =>
                        note("Open Ledger in your device settings."),
                      ),
                    )}
                  {button("Privacy policy", () => visit("privacy"))}
                  {button("Deletion instructions", () =>
                    visit("delete-account"),
                  )}
                  <Text selectable style={surface.hint}>
                    Privacy support · storagejalaj11@gmail.com
                  </Text>
                  {remove && button("Delete account", () => ask(true), true)}
                </>
              )}
              {!!message && (
                <Text accessibilityRole="alert" style={{ color: "#99243d" }}>
                  {message}
                </Text>
              )}
              {button(confirm ? "Cancel" : "Close", close)}
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}
    </View>
  );
}
