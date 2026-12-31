import { Slot } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { initialize } from "../storage/database";
export function ErrorBoundary() {
  return (
    <SafeAreaView>
      <Text>
        Ledger couldn't start safely. Restart the app without clearing its data.
      </Text>
    </SafeAreaView>
  );
}
import { useFonts } from "expo-font";
import { fonts } from "../design/fonts";
export default function Root() {
  const [loaded, error] = useFonts(fonts);
  if (!loaded && !error) return null;
  return (
    <SQLiteProvider databaseName="guest.db" onInit={initialize}>
      <Slot />
    </SQLiteProvider>
  );
}
