import { Launch } from "../design/Launch";
import "react-native-url-polyfill/auto";
import { registerRootComponent } from "expo";
import { useFonts } from "expo-font";
import { SQLiteProvider } from "expo-sqlite";
import { Component, type ReactNode } from "react";
import { Text } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { fonts } from "../design/fonts";
import { initialize } from "../storage/database";
import Home from "./index";

class StartupBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <SafeAreaView>
        <Text>
          Ledger couldn't start safely. Restart the app without clearing its
          data.
        </Text>
      </SafeAreaView>
    );
  }
}

function Ledger({ ledgerTask }: { ledgerTask: string }) {
  const [loaded, error] = useFonts(fonts);
  if (!loaded && !error) return <Launch markOnly />;
  return (
    <SQLiteProvider databaseName="guest.db" onInit={initialize}>
      <Home task={ledgerTask} />
    </SQLiteProvider>
  );
}

// Ledger uses a single native root. Screen navigation lives inside Home.
function Root({ ledgerTask = "local" }: { ledgerTask?: string }) {
  return (
    <SafeAreaProvider>
      <StartupBoundary>
        <Ledger ledgerTask={ledgerTask} />
      </StartupBoundary>
    </SafeAreaProvider>
  );
}
registerRootComponent(Root);
