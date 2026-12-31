import { ChevronDown } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { RoutesHelp } from "@/components/routes/RoutesHelp";
import { formatRelativeTime } from "@/lib/format";
import {
  getRouteStatsStatus,
  requestRouteRebuild,
  getRouteAnomalies,
  getCarrierAnomalies,
  getAttention,
  getInboundChecks,
  getRouteStats,
  getRouteRules,
  createRouteRule,
  updateRouteRule,
  deleteRouteRule,
  getRouteDevices,
  getCauseClasses,
  setCauseClass,
  deleteCauseClass,
  type RouteStatsStatus,
  type RouteAnomaly,
  type CarrierAnomaly,
  type AttentionItem,
  type InboundChecks,
  type RouteStatsRow,
  type RouteRule,
  type RouteRuleInput,
  type RouteDevice,
  type CauseClass,
  type CauseClassName,
} from "@/api/client";

function Select({
  className = "",
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={`relative ${className}`}>
      <select
        {...props}
        className="h-8 w-full appearance-none rounded-lg border border-input bg-background pl-3 pr-9 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      />
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}

const TH = "px-3 py-2 text-left font-medium whitespace-nowrap";
const TD = "px-3 py-1.5 whitespace-nowrap";

function errMsg(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function pct(v: string | number | null | undefined, digits = 1): string {
  if (v == null) return "—";
  return `${(Number(v) * 100).toFixed(digits)}%`;
}

function searchLink(npa: string, t: string): string {
  const qs = new URLSearchParams({ called: `1${npa}`, t });
  return `/?${qs.toString()}`;
}

function Table({
  head,
  children,
}: {
  head: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border overflow-auto max-h-[600px]">
      <table className="text-sm w-full">
        <thead className="bg-muted sticky top-0 z-10">
          <tr>
            {head.map((h) => (
              <th key={h} className={TH}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------------- status

function StatusCard() {
  const [status, setStatus] = useState<RouteStatsStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(() => {
    getRouteStatsStatus()
      .then((s) => {
        setStatus(s);
        setError(null);
      })
      .catch((err) => setError(errMsg(err)));
  }, []);

  useEffect(load, [load]);

  const rebuild = () => {
    requestRouteRebuild()
      .then((r) => {
        setNotice(r.status);
        load();
      })
      .catch((err) => setError(errMsg(err)));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Rollup status</CardTitle>
      </CardHeader>
      <CardContent className="text-sm space-y-2">
        {error && <p className="text-destructive">{error}</p>}
        {status && (
          <div className="flex flex-wrap gap-x-8 gap-y-1">
            <span>
              Last refresh:{" "}
              <strong>{formatRelativeTime(status.refreshed_at)}</strong>
            </span>
            <span>
              Last full rebuild:{" "}
              <strong>{formatRelativeTime(status.rebuilt_at)}</strong>
            </span>
            <span>
              Rows: <strong>{status.rows?.toLocaleString() ?? 0}</strong>
            </span>
            <span>
              Data from:{" "}
              <strong>
                {status.oldest_bucket
                  ? new Date(status.oldest_bucket).toLocaleDateString()
                  : "—"}
              </strong>
            </span>
            {status.rebuild_requested && (
              <Badge variant="secondary">Rebuild pending</Badge>
            )}
          </div>
        )}
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={rebuild}>
            Rebuild rollup
          </Button>
          <span className="text-xs text-muted-foreground">
            Runs automatically after route rules or cause classes change; use
            this to force one.
          </span>
        </div>
        {notice && <p className="text-xs text-muted-foreground">{notice}</p>}
      </CardContent>
    </Card>
  );
}

// ------------------------------------------------------- needs attention

function LevelBadge({ level }: { level: "alert" | "warning" | null }) {
  if (level === "alert") return <Badge variant="destructive">Alert</Badge>;
  if (level === "warning") return <Badge variant="secondary">Warning</Badge>;
  return <>—</>;
}

function callsLink(search: Record<string, string | null | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(search))
    if (value) qs.set(key, value);
  return `/?${qs.toString()}`;
}

function AttentionCard() {
  const [items, setItems] = useState<AttentionItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getAttention()
      .then((r) => setItems(r.results))
      .catch((err) => setError(errMsg(err)));
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          Needs attention{" "}
          <span className="font-normal text-muted-foreground">
            (last 24 hours)
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="text-sm">
        {error && <p className="text-destructive">{error}</p>}
        {!error && !items && <p className="text-muted-foreground">Checking…</p>}
        {items?.length === 0 && (
          <p className="text-muted-foreground">
            Nothing flagged, inbound or outbound.
          </p>
        )}
        {items && items.length > 0 && (
          <ul className="divide-y divide-border">
            {items.map((item) => (
              <li
                key={item.title}
                className="flex items-center gap-3 py-2 first:pt-0 last:pb-0"
              >
                <span className="w-16 shrink-0">
                  <LevelBadge level={item.level} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{item.title}</p>
                  <p className="text-muted-foreground">{item.detail}</p>
                </div>
                <Link
                  className="text-primary underline-offset-4 hover:underline text-xs"
                  to={callsLink(item.search)}
                >
                  Calls
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

// --------------------------------------------------------------- inbound

const INBOUND_WINDOWS: [string, string, string][] = [
  // minutes, label, time range for the call search
  ["60", "1 hour", "1h"],
  ["240", "4 hours", "4h"],
  ["1440", "24 hours", "24h"],
  ["4320", "3 days", "3d"],
  ["10080", "7 days", "7d"],
];

function InboundTab() {
  const [window, setWindow] = useState("1440");
  const [data, setData] = useState<InboundChecks | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    getInboundChecks(window)
      .then((r) => {
        setData(r);
        setError(null);
      })
      .catch((err) => setError(errMsg(err)))
      .finally(() => setLoading(false));
  }, [window]);

  useEffect(() => {
    // same pattern as AnomaliesTab
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const t = INBOUND_WINDOWS.find(([minutes]) => minutes === window)?.[2];

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Calls coming in on each trunk, compared with the other trunks for the
        same kind of caller. Rapid retries of one call count once.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">
            Window
          </label>
          <Select value={window} onChange={(e) => setWindow(e.target.value)}>
            {INBOUND_WINDOWS.map(([minutes, label]) => (
              <option key={minutes} value={minutes}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          {loading ? "Loading…" : "Refresh"}
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {data && data.trunks.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No inbound calls in this window.
        </p>
      )}
      {data && data.trunks.length > 0 && (
        <Table
          head={[
            "Level",
            "Route",
            "Caller ID",
            "Calls",
            "Connected",
            "Connect rate",
            "Other trunks",
            "Caller hangup",
            "Top causes",
            "",
          ]}
        >
          {data.trunks.map((r) => (
            <tr
              key={`${r.route}-${r.blocked}`}
              className="border-t border-border hover:bg-accent/50"
            >
              <td className={TD}>
                <LevelBadge level={r.level} />
              </td>
              <td className={TD}>{r.route}</td>
              <td className={TD}>{r.blocked ? "Blocked" : "Shown"}</td>
              <td className={TD}>{r.calls.toLocaleString()}</td>
              <td className={TD}>{r.connected.toLocaleString()}</td>
              <td className={TD}>{pct(r.connect_rate)}</td>
              <td className={TD}>{pct(r.other_rate)}</td>
              <td className={TD}>{r.hangups.toLocaleString()}</td>
              <td className={`${TD} text-xs`}>{r.top_causes || "—"}</td>
              <td className={TD}>
                <Link
                  className="text-primary underline-offset-4 hover:underline text-xs"
                  to={callsLink({
                    calling: r.caller_label,
                    device: r.device_term,
                    t,
                  })}
                >
                  Calls
                </Link>
              </td>
            </tr>
          ))}
        </Table>
      )}
      <h3 className="pt-2 text-sm font-medium">
        Numbers rejected as not in service
      </h3>
      <p className="text-sm text-muted-foreground">
        Calls that reached us for a number that never connected in this window.
        The number may not be set up.
      </p>
      {data && data.rejected_numbers.length === 0 && (
        <p className="text-sm text-muted-foreground">None in this window.</p>
      )}
      {data && data.rejected_numbers.length > 0 && (
        <Table
          head={["Level", "Number", "Route", "Calls", "Callers", "Last call", ""]}
        >
          {data.rejected_numbers.map((r) => (
            <tr
              key={`${r.route}-${r.number}`}
              className="border-t border-border hover:bg-accent/50"
            >
              <td className={TD}>
                <LevelBadge level={r.level} />
              </td>
              <td className={`${TD} font-mono`}>{r.number}</td>
              <td className={TD}>{r.route}</td>
              <td className={TD}>{r.calls}</td>
              <td className={TD}>{r.callers}</td>
              <td className={TD}>{new Date(r.last_seen).toLocaleString()}</td>
              <td className={TD}>
                <Link
                  className="text-primary underline-offset-4 hover:underline text-xs"
                  to={callsLink({ called: r.number, t })}
                >
                  Calls
                </Link>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}

// ------------------------------------------------------------- anomalies

function AnomaliesTab() {
  const [window, setWindow] = useState("1440");
  const [baselineDays, setBaselineDays] = useState("14");
  const [sigma, setSigma] = useState("3");
  const [showAll, setShowAll] = useState(false);
  const [rows, setRows] = useState<RouteAnomaly[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    getRouteAnomalies({
      window,
      baselineDays,
      sigma,
      ...(showAll ? { all: "true" } : {}),
    })
      .then((r) => {
        setRows(r.results);
        setError(null);
      })
      .catch((err) => setError(errMsg(err)))
      .finally(() => setLoading(false));
  }, [window, baselineDays, sigma, showAll]);

  useEffect(() => {
    // Filters changing is what re-runs the fetch; the sync setLoading(true)
    // is intentional (same pattern as AlertsPage).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const searchRange =
    Number(window) <= 60 ? "1h" : `${Math.ceil(Number(window) / 60)}h`;

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Area code × route pairs whose network-failure rate in the window is well
        above the same pair's baseline (same hour of day over the baseline
        days). A pair also failing on one route but fine on another usually
        means a carrier routing problem.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">
            Window
          </label>
          <Select value={window} onChange={(e) => setWindow(e.target.value)}>
            <option value="15">15 min</option>
            <option value="30">30 min</option>
            <option value="60">1 hour</option>
            <option value="240">4 hours</option>
            <option value="1440">24 hours</option>
          </Select>
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">
            Baseline days
          </label>
          <Input
            className="w-24"
            value={baselineDays}
            onChange={(e) => setBaselineDays(e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">
            Sigma
          </label>
          <Input
            className="w-20"
            value={sigma}
            onChange={(e) => setSigma(e.target.value)}
          />
        </div>
        <label className="flex items-center gap-2 text-sm pb-2">
          <Switch checked={showAll} onCheckedChange={setShowAll} />
          Show all pairs
        </label>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          {loading ? "Loading…" : "Refresh"}
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {!error && !loading && rows.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No anomalies in this window.
        </p>
      )}
      {rows.length > 0 && (
        <Table
          head={[
            "Area code",
            "Route",
            "Attempts",
            "Network fail",
            "Numbers / callers",
            "Capacity fail",
            "Fail rate",
            "Baseline",
            "Score (σ)",
            "Top causes",
            "Other route",
            "",
          ]}
        >
          {rows.map((r) => (
            <tr
              key={`${r.npa}-${r.route}`}
              className="border-t border-border hover:bg-accent/50"
            >
              <td className={`${TD} font-mono`}>{r.npa}</td>
              <td className={TD}>{r.route}</td>
              <td className={TD}>{r.attempts}</td>
              <td className={TD}>{r.network_failures}</td>
              <td className={TD}>
                {r.failing_numbers} / {r.failing_callers}
              </td>
              <td className={TD}>{r.capacity_failures}</td>
              <td className={TD}>
                <span
                  className={r.anomalous ? "text-destructive font-medium" : ""}
                >
                  {pct(r.failure_rate)}
                </span>
              </td>
              <td className={TD}>
                {pct(r.baseline_rate)}
                <span className="text-xs text-muted-foreground">
                  {" "}
                  (n={r.baseline_samples})
                </span>
              </td>
              <td className={TD}>
                {r.score == null ? "—" : Number(r.score).toFixed(1)}
              </td>
              <td className={`${TD} text-xs`}>{r.top_causes || "—"}</td>
              <td className={TD}>
                {r.other_route
                  ? `${r.other_route} ${pct(r.other_route_rate)}`
                  : "—"}
              </td>
              <td className={TD}>
                <Link
                  className="text-primary underline-offset-4 hover:underline text-xs"
                  to={searchLink(r.npa, searchRange)}
                >
                  Calls
                </Link>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}

// ------------------------------------------------------------- carriers

function CarriersTab() {
  const [window, setWindow] = useState("1440");
  const [showAll, setShowAll] = useState(false);
  const [rows, setRows] = useState<CarrierAnomaly[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    getCarrierAnomalies({ window, ...(showAll ? { all: "true" } : {}) })
      .then((r) => {
        setRows(r.results);
        setError(null);
      })
      .catch((err) => setError(errMsg(err)))
      .finally(() => setLoading(false));
  }, [window, showAll]);

  useEffect(() => {
    // same pattern as AnomaliesTab
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const searchRange =
    Number(window) <= 60 ? "1h" : `${Math.ceil(Number(window) / 60)}h`;

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        The same check split by the called number's carrier, to catch a problem
        reaching one carrier's numbers. Compared with the previous 7 days.
        Carrier is who the prefix was assigned to, so ported numbers may show
        under their old carrier.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">
            Window
          </label>
          <Select value={window} onChange={(e) => setWindow(e.target.value)}>
            <option value="30">30 min</option>
            <option value="60">1 hour</option>
            <option value="240">4 hours</option>
            <option value="1440">24 hours</option>
          </Select>
        </div>
        <label className="flex items-center gap-2 text-sm pb-2">
          <Switch checked={showAll} onCheckedChange={setShowAll} />
          Show all groups
        </label>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          {loading ? "Loading…" : "Refresh"}
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {!error && !loading && rows.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {showAll
            ? "No calls in this window."
            : "No warnings or alerts in this window."}
        </p>
      )}
      {rows.length > 0 && (
        <Table
          head={[
            "Level",
            "Area code",
            "Carrier",
            "Route",
            "Attempts",
            "Network fail",
            "Numbers / callers",
            "Fail rate",
            "Baseline",
            "Capacity fail",
            "Caller hangup",
            "Top causes",
            "Other route",
            "",
          ]}
        >
          {rows.map((r) => (
            <tr
              key={`${r.npa}-${r.carrier}-${r.route}`}
              className="border-t border-border hover:bg-accent/50"
            >
              <td className={TD}>
                {r.level === "alert" ? (
                  <Badge variant="destructive">Alert</Badge>
                ) : r.level === "warning" ? (
                  <Badge variant="secondary">Warning</Badge>
                ) : (
                  "—"
                )}
              </td>
              <td className={`${TD} font-mono`}>{r.npa}</td>
              <td className={TD}>{r.carrier}</td>
              <td className={TD}>{r.route}</td>
              <td className={TD}>{r.attempts}</td>
              <td className={TD}>{r.network_failures}</td>
              <td className={TD}>
                {r.failing_numbers} / {r.failing_callers}
              </td>
              <td className={TD}>{pct(r.failure_rate)}</td>
              <td className={TD}>
                {pct(r.baseline_rate)}
                <span className="text-xs text-muted-foreground">
                  {" "}
                  ({Number(r.baseline_attempts).toLocaleString()} calls)
                </span>
              </td>
              <td className={TD}>{r.capacity_failures}</td>
              <td className={TD}>{r.caller_hangups}</td>
              <td className={`${TD} text-xs`}>{r.top_causes || "—"}</td>
              <td className={TD}>
                {r.other_route
                  ? `${r.other_route} ${pct(r.other_route_rate)}`
                  : "—"}
              </td>
              <td className={TD}>
                <Link
                  className="text-primary underline-offset-4 hover:underline text-xs"
                  to={searchLink(r.npa, searchRange)}
                >
                  Calls
                </Link>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}

// ------------------------------------------------------------ area codes

function AreaCodesTab() {
  const [last, setLast] = useState("24h");
  const [npa, setNpa] = useState("");
  const [rows, setRows] = useState<RouteStatsRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    getRouteStats({ last, limit: "500", ...(npa ? { npa } : {}) })
      .then((r) => {
        setRows(r.results);
        setError(null);
      })
      .catch((err) => setError(errMsg(err)))
      .finally(() => setLoading(false));
  }, [last, npa]);

  useEffect(() => {
    // Filters changing is what re-runs the fetch; the sync setLoading(true)
    // is intentional (same pattern as AlertsPage).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">
            Time range
          </label>
          <Select value={last} onChange={(e) => setLast(e.target.value)}>
            <option value="1h">Last hour</option>
            <option value="6h">Last 6 hours</option>
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </Select>
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">
            Area codes (comma separated)
          </label>
          <Input
            className="w-56"
            placeholder="e.g. 360,503"
            defaultValue={npa}
            onBlur={(e) => setNpa(e.target.value.trim())}
            onKeyDown={(e) => {
              if (e.key === "Enter")
                setNpa((e.target as HTMLInputElement).value.trim());
            }}
          />
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          {loading ? "Loading…" : "Refresh"}
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {rows.length > 0 && (
        <Table
          head={[
            "Area code",
            "Route",
            "Attempts",
            "Answered",
            "Answer rate",
            "Caller hangup",
            "Busy/no answer/not in service",
            "Capacity fail",
            "Network fail",
            "Network fail rate",
            "Minutes",
            "",
          ]}
        >
          {rows.map((r) => (
            <tr
              key={`${r.npa}-${r.route}`}
              className="border-t border-border hover:bg-accent/50"
            >
              <td className={`${TD} font-mono`}>{r.npa}</td>
              <td className={TD}>{r.route}</td>
              <td className={TD}>{r.attempts.toLocaleString()}</td>
              <td className={TD}>{r.answered.toLocaleString()}</td>
              <td className={TD}>
                {r.answer_rate == null ? "—" : `${r.answer_rate}%`}
              </td>
              <td className={TD}>{r.caller_hangups}</td>
              <td className={TD}>{r.user_failures}</td>
              <td className={TD}>{r.capacity_failures}</td>
              <td className={TD}>{r.network_failures}</td>
              <td className={TD}>
                {r.network_failure_rate == null
                  ? "—"
                  : `${r.network_failure_rate}%`}
              </td>
              <td className={TD}>{r.talk_minutes.toLocaleString()}</td>
              <td className={TD}>
                <Link
                  className="text-primary underline-offset-4 hover:underline text-xs"
                  to={searchLink(r.npa, last)}
                >
                  Calls
                </Link>
              </td>
            </tr>
          ))}
        </Table>
      )}
      {!error && !loading && rows.length === 0 && (
        <p className="text-sm text-muted-foreground">No data.</p>
      )}
    </div>
  );
}

// ----------------------------------------------------------- route rules

const EMPTY_RULE: RouteRuleInput = {
  name: "",
  pattern: "",
  priority: 100,
  exclude: false,
  enabled: true,
};

function RulesTab() {
  const [rules, setRules] = useState<RouteRule[] | null>(null);
  const [devices, setDevices] = useState<RouteDevice[] | null>(null);
  const [form, setForm] = useState<RouteRuleInput>(EMPTY_RULE);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    // Separate requests: the device list scans a day of CDRs and is much
    // slower than the rules, so it must not hold them back.
    getRouteRules()
      .then((r) => setRules(r.rules))
      .catch((err) => setError(errMsg(err)));
    getRouteDevices("1d")
      .then((d) => setDevices(d.devices))
      .catch((err) => setError(errMsg(err)));
  }, []);

  useEffect(load, [load]);

  const save = () => {
    const op = editingId
      ? updateRouteRule(editingId, form)
      : createRouteRule(form);
    op.then(() => {
      setForm(EMPTY_RULE);
      setEditingId(null);
      setError(null);
      load();
    }).catch((err) => setError(errMsg(err)));
  };

  const edit = (r: RouteRule) => {
    setEditingId(r.id);
    setForm({
      name: r.name,
      pattern: r.pattern,
      priority: r.priority,
      exclude: r.exclude,
      enabled: r.enabled,
    });
  };

  const remove = (id: string) => {
    deleteRouteRule(id)
      .then(() => {
        setError(null);
        load();
      })
      .catch((err) => setError(errMsg(err)));
  };

  const prefill = (d: RouteDevice) => {
    setEditingId(null);
    const escaped = d.device.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    setForm({ ...EMPTY_RULE, name: d.default_route, pattern: `^${escaped}$` });
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Rules map a call's destination device (gateway port or SIP trunk) to a
        route name. Lowest priority wins; patterns are case-insensitive regular
        expressions. Gateways are counted by host name with no rule; SIP trunks
        are only counted when a rule names them. Exclude rules drop tie lines
        and other non-PSTN paths.
      </p>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Card>
        <CardContent className="pt-4 flex flex-wrap items-end gap-3">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Route name
            </label>
            <Input
              className="w-44"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Carrier SIP"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Device pattern (regex)
            </label>
            <Input
              className="w-64 font-mono"
              value={form.pattern}
              onChange={(e) =>
                setForm((f) => ({ ...f, pattern: e.target.value }))
              }
              placeholder="e.g. ^SBC-CARRIER"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Priority
            </label>
            <Input
              className="w-24"
              type="number"
              value={form.priority}
              onChange={(e) =>
                setForm((f) => ({ ...f, priority: Number(e.target.value) }))
              }
            />
          </div>
          <label className="flex items-center gap-2 text-sm pb-2">
            <Switch
              checked={form.exclude}
              onCheckedChange={(v) => setForm((f) => ({ ...f, exclude: v }))}
            />
            Exclude
          </label>
          <label className="flex items-center gap-2 text-sm pb-2">
            <Switch
              checked={form.enabled}
              onCheckedChange={(v) => setForm((f) => ({ ...f, enabled: v }))}
            />
            Enabled
          </label>
          <Button
            size="sm"
            onClick={save}
            disabled={!form.name.trim() || !form.pattern.trim()}
          >
            {editingId ? "Save rule" : "Add rule"}
          </Button>
          {editingId && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_RULE);
              }}
            >
              Cancel
            </Button>
          )}
        </CardContent>
      </Card>

      <Table head={["Priority", "Route", "Pattern", "Exclude", "Enabled", ""]}>
        {rules?.map((r) => (
          <tr key={r.id} className="border-t border-border hover:bg-accent/50">
            <td className={TD}>{r.priority}</td>
            <td className={TD}>{r.name}</td>
            <td className={`${TD} font-mono text-xs`}>{r.pattern}</td>
            <td className={TD}>{r.exclude ? "Yes" : ""}</td>
            <td className={TD}>{r.enabled ? "Yes" : "No"}</td>
            <td className={`${TD} text-right`}>
              <Button variant="ghost" size="sm" onClick={() => edit(r)}>
                Edit
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive"
                onClick={() => remove(r.id)}
              >
                Delete
              </Button>
            </td>
          </tr>
        ))}
        {!rules?.length && (
          <tr>
            <td className={`${TD} text-muted-foreground`} colSpan={6}>
              {rules ? "No rules yet." : error ? "Not loaded." : "Loading…"}
            </td>
          </tr>
        )}
      </Table>

      <div>
        <h3 className="text-sm font-medium mb-2">
          Off-net destination devices (last 24 hours)
        </h3>
        <Table head={["Device", "Calls", "Route", "Counted", ""]}>
          {devices?.map((d) => (
            <tr
              key={d.device}
              className="border-t border-border hover:bg-accent/50"
            >
              <td className={`${TD} font-mono text-xs`}>{d.device}</td>
              <td className={TD}>{d.calls.toLocaleString()}</td>
              <td className={TD}>
                {d.excluded ? (
                  <Badge variant="outline">excluded</Badge>
                ) : (
                  (d.rule_route ?? d.default_route)
                )}
              </td>
              <td className={TD}>
                {d.counted ? (
                  <Badge variant="secondary">counted</Badge>
                ) : (
                  <span className="text-muted-foreground text-xs">no</span>
                )}
              </td>
              <td className={`${TD} text-right`}>
                <Button variant="ghost" size="sm" onClick={() => prefill(d)}>
                  Add rule
                </Button>
              </td>
            </tr>
          ))}
          {!devices?.length && (
            <tr>
              <td className={`${TD} text-muted-foreground`} colSpan={5}>
                {devices
                  ? "No off-net calls in the last 24 hours."
                  : error
                    ? "Not loaded."
                    : "Loading…"}
              </td>
            </tr>
          )}
        </Table>
      </div>
    </div>
  );
}

// ---------------------------------------------------------- cause classes

const CLASS_HELP: Record<CauseClassName, string> = {
  normal: "Normal clearing (caller hung up before answer)",
  user: "Far end busy / no answer / number not in service — not a network problem",
  capacity: "No circuit / congestion — our trunks are full",
  network: "Everything else — counts toward anomaly alerts",
};

function CauseClassesTab() {
  const [classes, setClasses] = useState<CauseClass[]>([]);
  const [cause, setCause] = useState("");
  const [cls, setCls] = useState<CauseClassName>("user");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    getCauseClasses()
      .then((r) => {
        setClasses(r.classes);
        setError(null);
      })
      .catch((err) => setError(errMsg(err)));
  }, []);

  useEffect(load, [load]);

  const save = () => {
    setCauseClass(Number(cause), cls)
      .then(() => {
        setCause("");
        load();
      })
      .catch((err) => setError(errMsg(err)));
  };

  const remove = (c: number) => {
    deleteCauseClass(c)
      .then(load)
      .catch((err) => setError(errMsg(err)));
  };

  return (
    <div className="space-y-4">
      <ul className="text-sm text-muted-foreground list-disc pl-5">
        {(Object.keys(CLASS_HELP) as CauseClassName[]).map((k) => (
          <li key={k}>
            <strong className="text-foreground">{k}</strong>: {CLASS_HELP[k]}
          </li>
        ))}
        <li>Unlisted cause codes are treated as network.</li>
      </ul>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">
            Cause code
          </label>
          <Input
            className="w-28"
            type="number"
            value={cause}
            onChange={(e) => setCause(e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">
            Class
          </label>
          <Select
            value={cls}
            onChange={(e) => setCls(e.target.value as CauseClassName)}
          >
            <option value="normal">normal</option>
            <option value="user">user</option>
            <option value="capacity">capacity</option>
            <option value="network">network</option>
          </Select>
        </div>
        <Button size="sm" onClick={save} disabled={cause === ""}>
          Set class
        </Button>
      </div>
      <Table head={["Cause", "Description", "Class", ""]}>
        {classes.map((c) => (
          <tr
            key={c.cause}
            className="border-t border-border hover:bg-accent/50"
          >
            <td className={`${TD} font-mono`}>{c.cause}</td>
            <td className={TD}>{c.description || "—"}</td>
            <td className={TD}>
              <Badge
                variant={c.class === "network" ? "destructive" : "secondary"}
              >
                {c.class}
              </Badge>
            </td>
            <td className={`${TD} text-right`}>
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive"
                onClick={() => remove(c.cause)}
              >
                Remove
              </Button>
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}

// ------------------------------------------------------------------ page

export function RoutesPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Routes & area codes</h1>
          <p className="text-sm text-muted-foreground">
            Outside calls by area code and route, and how inbound calls are
            getting through on each trunk.
          </p>
        </div>
        <RoutesHelp />
      </div>
      <AttentionCard />
      <StatusCard />
      <Tabs defaultValue="anomalies">
        <TabsList>
          <TabsTrigger value="anomalies">Anomalies</TabsTrigger>
          <TabsTrigger value="carriers">Carriers</TabsTrigger>
          <TabsTrigger value="inbound">Inbound</TabsTrigger>
          <TabsTrigger value="area-codes">Area codes</TabsTrigger>
          <TabsTrigger value="rules">Route rules</TabsTrigger>
          <TabsTrigger value="causes">Cause classes</TabsTrigger>
        </TabsList>
        <TabsContent value="anomalies">
          <AnomaliesTab />
        </TabsContent>
        <TabsContent value="carriers">
          <CarriersTab />
        </TabsContent>
        <TabsContent value="inbound">
          <InboundTab />
        </TabsContent>
        <TabsContent value="area-codes">
          <AreaCodesTab />
        </TabsContent>
        <TabsContent value="rules">
          <RulesTab />
        </TabsContent>
        <TabsContent value="causes">
          <CauseClassesTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
