import { formatDuration } from "@/lib/format";
import type {
  AlertCheckResult,
  AlertDirection,
  AlertQualityMetric,
  AlertRule,
  AlertRuleType,
} from "@/api/client";

// Types that accept an optional label scope (org-wide unless one is
// chosen) as opposed to label_volume, where the label is the whole point.
export const LABEL_SCOPABLE_TYPES: AlertRuleType[] = [
  "volume_spike",
  "failure_rate",
  "quality_degradation",
];
// Types where "above vs. below the threshold" is a meaningful choice —
// failure_rate/long_call only make sense as "above" (a low failure rate or
// a call that stayed short isn't alert-worthy). quality_degradation's
// direction is implied by the chosen metric instead (MOS: worse = lower;
// jitter/latency/loss: worse = higher), so it's not in this list either.
export const DIRECTION_TYPES: AlertRuleType[] = ["volume_spike", "label_volume"];
// Types where the label is the selector itself, not an optional scope.
export const LABEL_REQUIRED_TYPES: AlertRuleType[] = ["label_volume", "failed_call"];
// Types whose breakdown is a list of individual calls, not top numbers.
export const CALL_LIST_TYPES: AlertRuleType[] = [
  "long_call",
  "quality_degradation",
  "failed_call",
];

// Types that count single calls over the limit, with a minimum number of them.
export const MIN_CALLS_TYPES: AlertRuleType[] = [
  "long_call",
  "quality_degradation",
];

export const TYPE_LABELS: Record<AlertRuleType, string> = {
  volume_spike: "Volume Spike",
  failure_rate: "Failure Rate",
  label_volume: "Label Volume",
  long_call: "Long Call",
  quality_degradation: "Quality Degradation",
  failed_call: "Failed Calls",
};

export const METRIC_LABELS: Record<AlertQualityMetric, string> = {
  mos: "MOS",
  jitter: "Jitter",
  latency: "Latency",
  loss: "Packet Loss",
};

export function formatMetricValue(
  metric: AlertQualityMetric | null | undefined,
  value: number,
): string {
  switch (metric) {
    case "mos":
      return value.toFixed(2);
    case "jitter":
    case "latency":
      return `${Math.round(value)}ms`;
    case "loss":
      return `${Math.round(value)} pkts`;
    default:
      return String(value);
  }
}

export function thresholdHint(
  type: AlertRuleType,
  direction: AlertDirection,
  metric: AlertQualityMetric,
): string {
  const below = direction === "below";
  switch (type) {
    case "volume_spike":
      return below
        ? "Multiplier — e.g. 0.5 means alert if call volume drops to 50% or less of the prior window (device/trunk-down detection)"
        : "Multiplier — e.g. 2 means alert if call volume is 2x the prior window";
    case "failure_rate":
      return "Percent — e.g. 20 means alert if 20% or more of calls failed";
    case "label_volume":
      return below
        ? "Count — e.g. 5 means alert if fewer than 5 calls match the chosen label in the window (e.g. recording silently stopped)"
        : "Count — e.g. 50 means alert if 50 or more calls match the chosen label in the window";
    case "long_call":
      return "Seconds — e.g. 3600 means calls longer than 1 hour. Alerts once the minimum number of calls is reached";
    case "quality_degradation":
      switch (metric) {
        case "mos":
          return "MOS score — e.g. 3.5 means calls with MOS below 3.5. Alerts once the minimum number of calls is reached";
        case "jitter":
          return "Milliseconds — e.g. 50 means calls with jitter over 50ms";
        case "latency":
          return "Milliseconds — e.g. 150 means calls with latency over 150ms";
        case "loss":
          return "Packets — e.g. 10 means calls that lose more than 10 packets";
      }
      break;
    case "failed_call":
      return "Count — e.g. 1 means alert on any failed call matching the chosen label (e.g. Emergency → failed 911 calls)";
  }
  return "";
}

export function formatThreshold(rule: AlertRule): string {
  const below = rule.direction === "below";
  const min = rule.minCalls > 1 ? `, ${rule.minCalls}+ calls` : "";
  switch (rule.type) {
    case "volume_spike":
      return `${below ? "≤" : "≥"}${rule.threshold}x`;
    case "failure_rate":
      return `${rule.threshold}%`;
    case "label_volume":
      return `${below ? "<" : "≥"}${rule.threshold} calls`;
    case "long_call":
      return `over ${formatDuration(rule.threshold)}${min}`;
    case "quality_degradation": {
      const worse = rule.metric === "mos" ? "<" : ">";
      return `${rule.metric ? METRIC_LABELS[rule.metric] : "metric"} ${worse} ${formatMetricValue(rule.metric, rule.threshold)}${min}`;
    }
    case "failed_call":
      return `≥${rule.threshold} failed`;
  }
}

// What a rule measures right now, next to its limit.
export function currentValue(r: AlertCheckResult): string {
  const label = r.labelName ? ` — ${r.labelName}` : "";
  switch (r.type) {
    case "volume_spike":
      return `${r.current} vs ${r.baseline} prior${r.value !== null ? ` (${r.value}x)` : ""}${label}`;
    case "failure_rate":
      return `${r.current}/${r.baseline} failed (${r.value}%)${label}`;
    case "label_volume":
      return `${r.current} calls${label}`;
    case "long_call":
      return `${r.current} over the limit${r.value !== null ? ` (longest ${formatDuration(r.value)})` : ""}`;
    case "quality_degradation":
      return `${r.current} of ${r.baseline} calls${r.value !== null ? ` (worst ${formatMetricValue(r.metric, r.value)})` : ""}${label}`;
    case "failed_call":
      return `${r.current} of ${r.baseline} failed${label}`;
  }
}
