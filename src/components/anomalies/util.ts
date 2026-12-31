export const TD = "px-3 py-1.5 whitespace-nowrap";

// minutes, label, time range for the call search
export const WINDOWS: [string, string, string][] = [
  ["60", "1 hour", "1h"],
  ["240", "4 hours", "4h"],
  ["1440", "24 hours", "24h"],
  ["4320", "3 days", "3d"],
  ["10080", "7 days", "7d"],
];

export function searchRange(window: string): string {
  return WINDOWS.find(([minutes]) => minutes === window)?.[2] ?? "24h";
}

export function windowLabel(window: string): string {
  return WINDOWS.find(([minutes]) => minutes === window)?.[1] ?? "24 hours";
}

export function errMsg(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export function pct(v: string | number | null | undefined, digits = 1): string {
  if (v == null) return "—";
  return `${(Number(v) * 100).toFixed(digits)}%`;
}

export function callsLink(
  search: Record<string, string | null | undefined>,
): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(search))
    if (value) qs.set(key, value);
  return `/?${qs.toString()}`;
}
