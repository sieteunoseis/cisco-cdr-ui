import { useState } from "react";
import { WINDOWS } from "@/components/anomalies/util";

const KEY = "anomalies-window";
const DEFAULT = "1440";

// The Anomalies page's time window in minutes, remembered in this browser.
export function useAnomalyWindow() {
  const [window, setWindow] = useState(() => {
    const stored = localStorage.getItem(KEY);
    return WINDOWS.some(([minutes]) => minutes === stored)
      ? (stored as string)
      : DEFAULT;
  });
  const change = (value: string) => {
    setWindow(value);
    localStorage.setItem(KEY, value);
  };
  return [window, change] as const;
}
