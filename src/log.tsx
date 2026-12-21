import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { createContext, useEffect, useState } from "react";
import { AppState } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { queue, demo } from "./store";
import type { Visit } from "./queue";

function useLog() {
  const [state, set] = useState({
    visits: [] as Visit[],
    pending: 0,
    active: null as string | null,
    online: false,
    error: false,
  });
  useEffect(() => {
    let connected = false,
      foreground = AppState.currentState !== "background",
      disposed = false;
    let current: string | null = null;
    function refresh(active = current) {
      if (disposed) return;
      current = active;
      set({
        visits: queue.today(),
        pending: queue.pending(),
        active,
        online: connected && !demo.offline,
        error: false,
      });
    }
    const ready = () => !disposed && foreground && connected && !demo.offline;
    function tick(force = false) {
      if (!foreground || disposed) return;
      try {
        refresh();
        if (queue.pending())
          void queue.sync(ready, refresh, force).catch(failed);
      } catch {
        failed();
      }
    }
    function failed() {
      if (!disposed) set((s) => ({ ...s, error: true }));
    }
    controls.reload = tick;
    const unsubscribe = NetInfo.addEventListener((s) => {
      connected = s.isConnected === true && s.isInternetReachable !== false;
      tick();
    });
    const listener = AppState.addEventListener("change", (s) => {
      foreground = s === "active";
      tick();
    });
    const timer = setInterval(() => tick(), 2000);
    tick();
    return () => {
      disposed = true;
      unsubscribe();
      listener.remove();
      clearInterval(timer);
    };
  }, []);
  return state;
}
export const controls: { reload: (force?: boolean) => void } = {
  reload: () => {},
};
export const Log = createContext<ReturnType<typeof useLog> | null>(null);
export default function Layout() {
  const state = useLog();
  return (
    <Log.Provider value={state}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "#F7F7EF" },
        }}
      />
    </Log.Provider>
  );
}
