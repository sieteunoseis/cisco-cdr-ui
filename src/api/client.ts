import type { LabelRule, LabelField, PaletteKey } from "@/hooks/useLabelRules";

const BASE_URL =
  (window as any).__ENV__?.API_URL || import.meta.env.VITE_API_URL || "";

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (res.status === 204) return null as T;
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `API error: ${res.status}`);
  }
  return res.json();
}

export function searchCdr(params: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiFetch<{
    count: number;
    results: any[];
    nextCursor: { beforeTime: string; beforePkid: string } | null;
  }>(`/api/v1/cdr/search?${qs}`);
}

export function traceCdr(callId: string, callManagerId?: string) {
  const qs = callManagerId ? `?callmanager_id=${callManagerId}` : "";
  return apiFetch<{ cdr: any[]; cmr: any[]; sdl_trace_command: string | null }>(
    `/api/v1/cdr/trace/${callId}${qs}`,
  );
}

export function qualityCdr(params: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiFetch<{ count: number; results: any[] }>(
    `/api/v1/cdr/quality?${qs}`,
  );
}

export function executeSql(query: string, signal?: AbortSignal) {
  return apiFetch<{
    columns: string[];
    rows: any[];
    count: number;
    duration_ms: number;
  }>("/api/v1/cdr/sql", {
    method: "POST",
    body: JSON.stringify({ query }),
    signal,
  });
}

interface SipLadderResult {
  messages: any[];
  count: number;
  callIds: string[];
  files_searched: number;
  timeWindow: { from: string; to: string };
  cucmNode?: { hostname: string; ip: string | null };
  ipDns?: Record<string, string>;
}

export interface SipLadderJobStatus {
  jobId: string;
  status: "pending" | "downloading" | "parsing" | "complete" | "error";
  progress: { filesTotal: number; filesDownloaded: number; node: string };
  elapsed?: number;
  result?: SipLadderResult;
  error?: string;
}

// Start a background SIP ladder job
export function sipLadderStart(callId: string, callManagerId?: string) {
  return apiFetch<SipLadderJobStatus>("/api/v1/cdr/logs/sip-ladder", {
    method: "POST",
    body: JSON.stringify({ callId, callManagerId }),
  });
}

// Poll for job status
export function sipLadderStatus(jobId: string) {
  return apiFetch<SipLadderJobStatus>(
    `/api/v1/cdr/logs/sip-ladder/status/${encodeURIComponent(jobId)}`,
  );
}

// Convenience: start job and poll until complete
export function sipLadder(
  callId: string,
  callManagerId?: string,
  onProgress?: (status: SipLadderJobStatus) => void,
): Promise<SipLadderResult> {
  return new Promise(async (resolve, reject) => {
    try {
      const start = await sipLadderStart(callId, callManagerId);
      if (start.status === "complete" && start.result) {
        return resolve(start.result);
      }

      const jobId = start.jobId;
      const poll = async () => {
        try {
          const status = await sipLadderStatus(jobId);
          onProgress?.(status);
          if (status.status === "complete" && status.result) {
            resolve(status.result);
          } else if (status.status === "error") {
            reject(new Error(status.error || "SIP trace download failed"));
          } else {
            setTimeout(poll, 2000);
          }
        } catch (err) {
          reject(err);
        }
      };
      setTimeout(poll, 2000);
    } catch (err) {
      reject(err);
    }
  });
}

export function collectLogs(callId: string, callManagerId?: string) {
  return apiFetch<{
    cluster: string;
    host: string;
    timeWindow: any;
    files: any[];
    count: number;
  }>("/api/v1/cdr/logs/collect", {
    method: "POST",
    body: JSON.stringify({ callId, callManagerId }),
  });
}

export function relatedCalls(
  callId: string,
  callManagerId?: string,
  windowSeconds?: number,
) {
  const params = new URLSearchParams();
  if (callManagerId) params.set("callmanager_id", callManagerId);
  if (windowSeconds) params.set("window", String(windowSeconds));
  const qs = params.toString();
  return apiFetch<{ count: number; results: any[] }>(
    `/api/v1/cdr/related/${callId}${qs ? `?${qs}` : ""}`,
  );
}

export function sqlSchema() {
  return apiFetch<{
    tables: Record<string, { name: string; type: string }[]>;
  }>("/api/v1/cdr/sql/schema");
}

export function healthCheck() {
  return apiFetch<any>("/api/v1/health");
}

// Starred calls
export function getStarred() {
  return apiFetch<{ starred: any[]; count: number }>("/api/v1/starred");
}

export function isStarred(callId: string, callManagerId: string) {
  return apiFetch<{ starred: boolean; data: any }>(
    `/api/v1/starred/${callId}/${callManagerId}`,
  );
}

export function starCall(callId: string, callManagerId: string, note?: string) {
  return apiFetch<{ starred: boolean; data: any }>(
    `/api/v1/starred/${callId}/${callManagerId}`,
    { method: "POST", body: JSON.stringify({ note }) },
  );
}

export function unstarCall(callId: string, callManagerId: string) {
  return apiFetch<{ starred: boolean }>(
    `/api/v1/starred/${callId}/${callManagerId}`,
    { method: "DELETE" },
  );
}

export function checkStarred(
  calls: { callId: string; callManagerId: string }[],
) {
  return apiFetch<{ starred: Record<string, boolean> }>(
    "/api/v1/starred/check",
    { method: "POST", body: JSON.stringify({ calls }) },
  );
}

// Snapshots
export function getSnapshots(callId: string, cmId: string) {
  return apiFetch<{ snapshots: any[] }>(`/api/v1/snapshots/${callId}/${cmId}`);
}

export function getSnapshot(
  callId: string,
  cmId: string,
  type: string,
  device?: string,
) {
  const params = device ? `?device=${device}` : "";
  return apiFetch<any>(`/api/v1/snapshots/${callId}/${cmId}/${type}${params}`);
}

export function saveSnapshot(
  callId: string,
  cmId: string,
  type: string,
  content: string | object,
  deviceName?: string,
) {
  return apiFetch<{ saved: boolean; filePath: string }>(
    `/api/v1/snapshots/${callId}/${cmId}`,
    {
      method: "POST",
      body: JSON.stringify({ type, deviceName, content }),
    },
  );
}

// Device info
export function getDeviceBatch(devices: string[], clusterId?: string) {
  return apiFetch<{ devices: Record<string, any> }>("/api/v1/device/batch", {
    method: "POST",
    body: JSON.stringify({ devices, cluster: clusterId }),
  });
}

export function getDeviceInfo(deviceName: string, clusterId?: string) {
  const qs = clusterId ? `?cluster=${encodeURIComponent(clusterId)}` : "";
  return apiFetch<{
    found: boolean;
    deviceName: string;
    ip: string | null;
    status: string;
    statusReason: number;
    statusReasonText: string;
    model: string;
    protocol: string;
    activeLoadId: string;
    dirNumber: string;
    description: string;
    webCapable: boolean;
    webPages: Record<string, string> | null;
  }>(`/api/v1/device/${deviceName}${qs}`);
}

export function getPhoneLogs(deviceName: string, clusterId?: string) {
  const params = clusterId ? `?cluster=${clusterId}` : "";
  return apiFetch<{ logs: string[] }>(
    `/api/v1/device/${deviceName}/logs${params}`,
  );
}

export function getPhoneWebPage(
  deviceName: string,
  page: string,
  clusterId?: string,
) {
  const qs = clusterId ? `?cluster=${encodeURIComponent(clusterId)}` : "";
  return apiFetch<{
    deviceName: string;
    ip: string;
    page: string;
    data?: { key: string; val: string }[];
    text?: string;
  }>(`/api/v1/device/${deviceName}/web/${page}${qs}`);
}

// Label rules
export function getLabels() {
  return apiFetch<{ rules: LabelRule[] }>("/api/v1/labels");
}

export function createLabel(rule: {
  label: string;
  color: PaletteKey;
  fields: LabelField[];
  pattern: string;
  enabled: boolean;
  external?: boolean;
}) {
  return apiFetch<{ rule: LabelRule }>("/api/v1/labels", {
    method: "POST",
    body: JSON.stringify(rule),
  });
}

export function updateLabel(
  id: string,
  patch: Partial<{
    label: string;
    color: PaletteKey;
    fields: LabelField[];
    pattern: string;
    enabled: boolean;
    external: boolean;
  }>,
) {
  return apiFetch<{ rule: LabelRule }>(`/api/v1/labels/${id}`, {
    method: "PUT",
    body: JSON.stringify(patch),
  });
}

export function deleteLabel(id: string) {
  return apiFetch<{ deleted: boolean }>(`/api/v1/labels/${id}`, {
    method: "DELETE",
  });
}

export function importLabels(rules: Omit<LabelRule, "id" | "createdAt">[]) {
  return apiFetch<{ imported: number; rules: LabelRule[] }>(
    "/api/v1/labels/bulk",
    { method: "POST", body: JSON.stringify({ rules }) },
  );
}

export function resetLabels() {
  return apiFetch<{ rules: LabelRule[] }>("/api/v1/labels/reset", {
    method: "POST",
  });
}

// Alert rules
export interface AttentionItem {
  level: "alert" | "warning";
  direction: "inbound" | "outbound" | null;
  title: string;
  detail: string;
  search?: Record<string, string>;
  links?: { label: string; search: Record<string, string> }[];
  tab?: string;
  since?: string | null;
  // stopped trunks that can be taken off the list
  dismiss?: string[];
  rule_id?: string;
  rule_type?: AlertRuleType;
  metric?: AlertQualityMetric | null;
}

export function dismissStoppedTrunks(devices: string[]) {
  return apiFetch<{ dismissed: number }>(
    "/api/v1/routes/stopped-trunks/dismiss",
    { method: "POST", body: JSON.stringify({ devices }) },
  );
}

// `errors` names the checks that could not run.
export function getAttention(window: string) {
  return apiFetch<{
    count: number;
    results: AttentionItem[];
    errors: string[];
  }>(`/api/v1/routes/attention?window=${window}`);
}

export interface RouteLevel {
  route: string;
  level: "alert" | "warning" | null;
  attempts: number;
  network_failures: number;
  capacity_failures: number;
  failing_numbers: number;
  failing_callers: number;
  failure_rate: number;
  baseline_rate: number | null;
  baseline_attempts: number;
  top_causes: string | null;
}

export function getRouteLevels(params: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiFetch<{ count: number; results: RouteLevel[] }>(
    `/api/v1/routes/route-anomalies?${qs}`,
  );
}

export interface RepeatFailures {
  window: number;
  dead_numbers: {
    number: string;
    calls: number;
    callers: number;
    top_caller: string | null;
    routes: string;
    last_seen: string;
  }[];
  undialed_lines: {
    device: string;
    line: string | null;
    calls: number;
    last_seen: string;
  }[];
}

export function getRepeatFailures(window: string) {
  return apiFetch<RepeatFailures>(
    `/api/v1/routes/repeat-failures?window=${window}`,
  );
}

export interface CallerGroup {
  name: string;
  pattern: string;
}

export function getCallerGroups() {
  return apiFetch<{ groups: CallerGroup[] }>("/api/v1/routes/caller-groups");
}

export function saveCallerGroup(group: CallerGroup) {
  return apiFetch<{ group: CallerGroup }>("/api/v1/routes/caller-groups", {
    method: "POST",
    body: JSON.stringify(group),
  });
}

export function deleteCallerGroup(name: string) {
  return apiFetch<void>(
    `/api/v1/routes/caller-groups/${encodeURIComponent(name)}`,
    { method: "DELETE" },
  );
}

export interface InboundTrunk {
  route: string;
  blocked: boolean;
  calls: number;
  hangups: number;
  connected: number;
  connect_rate: number | null;
  other_rate: number | null;
  caller_label: string | null;
  device_term: string | null;
  top_causes: string | null;
  level: "alert" | "warning" | null;
}

export interface RejectedNumber {
  route: string;
  number: string;
  calls: number;
  callers: number;
  last_seen: string;
  level: "warning" | null;
}

export interface InboundChecks {
  window: number;
  trunks: InboundTrunk[];
  rejected_numbers: RejectedNumber[];
}

export function getInboundChecks(window: string) {
  return apiFetch<InboundChecks>(
    `/api/v1/routes/inbound?${new URLSearchParams({ window })}`,
  );
}

export type AlertRuleType =
  | "volume_spike"
  | "failure_rate"
  | "label_volume"
  | "long_call"
  | "quality_degradation"
  | "failed_call";

export type AlertDirection = "above" | "below";
export type AlertQualityMetric = "mos" | "jitter" | "latency" | "loss";

export interface AlertRule {
  id: string;
  name: string;
  type: AlertRuleType;
  window: string;
  threshold: number;
  enabled: boolean;
  labelId: string | null;
  direction: AlertDirection;
  metric: AlertQualityMetric | null;
  minCalls: number;
  createdAt: string;
}

export interface AlertCheckResult extends AlertRule {
  triggered: boolean;
  current: number;
  baseline: number;
  value: number | null;
  labelName?: string;
}

export function getAlertRules() {
  return apiFetch<{ rules: AlertRule[] }>("/api/v1/alerts/rules");
}

export function createAlertRule(rule: {
  name: string;
  type: AlertRuleType;
  window: string;
  threshold: number;
  enabled: boolean;
  labelId?: string | null;
  direction?: AlertDirection;
  metric?: AlertQualityMetric;
  minCalls?: number;
}) {
  return apiFetch<{ rule: AlertRule }>("/api/v1/alerts/rules", {
    method: "POST",
    body: JSON.stringify(rule),
  });
}

export function updateAlertRule(
  id: string,
  patch: Partial<{
    name: string;
    type: AlertRuleType;
    window: string;
    threshold: number;
    enabled: boolean;
    labelId: string | null;
    direction: AlertDirection;
    metric: AlertQualityMetric;
    minCalls: number;
  }>,
) {
  return apiFetch<{ rule: AlertRule }>(`/api/v1/alerts/rules/${id}`, {
    method: "PUT",
    body: JSON.stringify(patch),
  });
}

export function deleteAlertRule(id: string) {
  return apiFetch<{ deleted: boolean }>(`/api/v1/alerts/rules/${id}`, {
    method: "DELETE",
  });
}

export function checkAlerts() {
  return apiFetch<{ results: AlertCheckResult[] }>("/api/v1/alerts/check");
}

export interface AlertBreakdownEntry {
  number: string;
  current?: number;
  prior?: number;
  delta?: number;
  total?: number;
  failed?: number;
  rate?: number;
  count?: number;
}

// Shared shape for the two per-call (rather than per-number) breakdown
// types: long_call sets durationSeconds, quality_degradation sets
// metricValue, failed_call sets causeValue/causeDescription/origDevice.
export interface LongCallEntry {
  callingNumber: string | null;
  calledNumber: string | null;
  durationSeconds?: number;
  metricValue?: number;
  causeValue?: number;
  causeDescription?: string | null;
  origDevice?: string | null;
  datetimeOrigination: string;
  callId: string;
  callManagerId: string;
}

export function getAlertBreakdown(id: string) {
  return apiFetch<{
    byCalling?: AlertBreakdownEntry[];
    byCalled?: AlertBreakdownEntry[];
    calls?: LongCallEntry[];
  }>(`/api/v1/alerts/rules/${id}/breakdown`);
}

// DN map
export interface SeatMapSeat {
  number: string;
  configured: boolean;
  description: string | null;
}

export type SeatMapResponse =
  | { eligible: false }
  | {
      eligible: true;
      prefix: string;
      totalCount: number;
      totalPages: number;
      page: number;
      seats: SeatMapSeat[];
    };

export function getNumplanSeats(pattern: string, page: number) {
  return apiFetch<SeatMapResponse>(
    `/api/v1/numplan/seats?pattern=${encodeURIComponent(pattern)}&page=${page}`,
  );
}

export interface NumplanDevice {
  name: string;
  description: string | null;
  adminUrl: string | null;
}

export function getNumplanDevices(number: string) {
  return apiFetch<{ devices: NumplanDevice[] }>(
    `/api/v1/numplan/devices?number=${encodeURIComponent(number)}`,
  );
}

export interface CallCounts {
  last24h: number;
  last7d: number;
  last30d: number;
}

export function getNumplanCallCounts(numbers: string[]) {
  return apiFetch<{ counts: Record<string, CallCounts> }>(
    `/api/v1/numplan/call-counts?numbers=${encodeURIComponent(numbers.join(","))}`,
  );
}

// Spam check
// Nomorobo is just { isSpam }. Scout returns its full raw result (carrier,
// line type, porting, geo/LATA/OCN data, etc.) — the index signature lets
// the UI render whatever fields are present without the client needing to
// enumerate every one of Scout's fields.
export interface SpamProviderResult {
  isSpam: boolean;
  error?: string;
  [key: string]: unknown;
}

export interface SpamCheckResult {
  isSpam: boolean;
  providers: Record<string, SpamProviderResult>;
}

export function checkSpam(number: string) {
  return apiFetch<SpamCheckResult>("/api/v1/spam/check", {
    method: "POST",
    body: JSON.stringify({ number }),
  });
}

export interface CachedSpamCheck extends SpamCheckResult {
  checkedAt: string;
}

export function getSpamChecked(numbers: string[]) {
  const q = encodeURIComponent(numbers.join(","));
  return apiFetch<{ results: Record<string, CachedSpamCheck> }>(
    `/api/v1/spam/checked?numbers=${q}`,
  );
}

// Saved SQL queries — shared/team-visible (backend-stored), not per-browser.
export interface SavedQueryRecord {
  id: string;
  name: string;
  query: string;
  createdAt: string;
}

export function getSavedQueries() {
  return apiFetch<{ queries: SavedQueryRecord[] }>("/api/v1/saved-queries");
}

export function createSavedQuery(name: string, query: string) {
  return apiFetch<{ query: SavedQueryRecord }>("/api/v1/saved-queries", {
    method: "POST",
    body: JSON.stringify({ name, query }),
  });
}

export function updateSavedQuery(
  id: string,
  patch: Partial<{ name: string; query: string }>,
) {
  return apiFetch<{ query: SavedQueryRecord }>(`/api/v1/saved-queries/${id}`, {
    method: "PUT",
    body: JSON.stringify(patch),
  });
}

export function deleteSavedQuery(id: string) {
  return apiFetch<{ deleted: boolean }>(`/api/v1/saved-queries/${id}`, {
    method: "DELETE",
  });
}

// --- Routes & area codes (processor /api/v1/routes) ---

export interface RouteRule {
  id: string;
  name: string;
  pattern: string;
  priority: number;
  exclude: boolean;
  enabled: boolean;
  createdAt?: string;
}

export type RouteRuleInput = Omit<RouteRule, "id" | "createdAt">;

export interface RouteDevice {
  device: string;
  default_route: string;
  rule_route: string | null;
  excluded: boolean;
  counted: boolean;
  calls: number;
}

export type CauseClassName = "normal" | "user" | "capacity" | "network";

export interface CauseClass {
  cause: number;
  class: CauseClassName;
  description: string | null;
}

export interface RouteStatsRow {
  npa: string;
  route: string;
  attempts: number;
  answered: number;
  answer_rate: string | null;
  caller_hangups: number;
  user_failures: number;
  capacity_failures: number;
  network_failures: number;
  network_failure_rate: string | null;
  talk_minutes: number;
}

export interface RouteAnomaly {
  npa: string;
  route: string;
  attempts: string;
  network_failures: string;
  capacity_failures: string;
  failure_rate: string | null;
  baseline_rate: string | null;
  baseline_stddev: string | null;
  baseline_samples: string;
  score: string | null;
  top_causes: string | null;
  other_route: string | null;
  other_route_rate: string | null;
  anomalous: boolean;
  failing_numbers: string;
  failing_callers: string;
}

export interface CarrierAnomaly {
  npa: string;
  carrier: string;
  route: string;
  level: "alert" | "warning" | null;
  attempts: string;
  network_failures: string;
  failing_numbers: string;
  failing_callers: string;
  capacity_failures: string;
  caller_hangups: string;
  failure_rate: string | null;
  baseline_rate: string | null;
  baseline_attempts: string;
  top_causes: string | null;
  other_route: string | null;
  other_route_rate: string | null;
}

export interface RouteStatsStatus {
  rebuilt_at: string | null;
  refreshed_at: string | null;
  rebuild_requested: boolean;
  oldest_bucket: string | null;
  newest_bucket: string | null;
  rows: number;
}

export function getRouteRules() {
  return apiFetch<{ rules: RouteRule[] }>("/api/v1/routes/rules");
}

export function createRouteRule(rule: RouteRuleInput) {
  return apiFetch<{ rule: RouteRule }>("/api/v1/routes/rules", {
    method: "POST",
    body: JSON.stringify(rule),
  });
}

export function updateRouteRule(id: string, rule: RouteRuleInput) {
  return apiFetch<{ rule: RouteRule }>(`/api/v1/routes/rules/${id}`, {
    method: "PUT",
    body: JSON.stringify(rule),
  });
}

export function deleteRouteRule(id: string) {
  return apiFetch<null>(`/api/v1/routes/rules/${id}`, { method: "DELETE" });
}

export function getRouteDevices(last = "1d") {
  return apiFetch<{ devices: RouteDevice[] }>(
    `/api/v1/routes/devices?last=${encodeURIComponent(last)}`,
  );
}

export function getCauseClasses() {
  return apiFetch<{ classes: CauseClass[]; default: CauseClassName }>(
    "/api/v1/routes/cause-classes",
  );
}

export function setCauseClass(cause: number, cls: CauseClassName) {
  return apiFetch<{ cause: number; class: CauseClassName }>(
    `/api/v1/routes/cause-classes/${cause}`,
    { method: "PUT", body: JSON.stringify({ class: cls }) },
  );
}

export function deleteCauseClass(cause: number) {
  return apiFetch<null>(`/api/v1/routes/cause-classes/${cause}`, {
    method: "DELETE",
  });
}

export function getRouteStats(params: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiFetch<{ count: number; results: RouteStatsRow[] }>(
    `/api/v1/routes/stats?${qs}`,
  );
}

export function getRouteAnomalies(params: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiFetch<{ count: number; results: RouteAnomaly[] }>(
    `/api/v1/routes/anomalies?${qs}`,
  );
}

export function getCarrierAnomalies(params: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiFetch<{ count: number; results: CarrierAnomaly[] }>(
    `/api/v1/routes/carrier-anomalies?${qs}`,
  );
}

export function getRouteStatsStatus() {
  return apiFetch<RouteStatsStatus>("/api/v1/routes/status");
}

export function requestRouteRebuild() {
  return apiFetch<{ status: string }>("/api/v1/routes/rebuild", {
    method: "POST",
  });
}
