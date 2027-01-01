import { createContext, useEffect, useRef } from "react";
import { AppState, BackHandler, Platform } from "react-native";

import { workspace } from "./workspace";
export { workspace };
export const Session = createContext<ReturnType<typeof workspace> | undefined>(
  undefined,
);
export function useAndroidBack(enabled: boolean, handler: () => boolean) {
  const latest = useRef(handler);
  latest.current = handler;
  useEffect(() => {
    if (!enabled || Platform.OS !== "android") return;
    const listener = BackHandler.addEventListener("hardwareBackPress", () =>
      latest.current(),
    );
    return () => listener.remove();
  }, [enabled]);
}

// Flush on pause or unmount as well as after a short typing pause.
export function useCheckpoint(save: () => void, immediate = false) {
  const pending = useRef<() => void>(() => {});
  useEffect(() => {
    pending.current = save;
    if (immediate) {
      save();
      return;
    }
    const timer = setTimeout(save, 250);
    return () => clearTimeout(timer);
  });
  useEffect(() => {
    if (Platform.OS === "web") return;
    const sub = AppState.addEventListener("change", (s) => {
      if (s !== "active") pending.current();
    });
    return () => {
      sub.remove();
      pending.current();
    };
  }, []);
}
