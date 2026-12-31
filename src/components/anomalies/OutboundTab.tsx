import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  getCarrierAnomalies,
  getRouteAnomalies,
  getRouteLevels,
} from "@/api/client";
import {
  CallsLink,
  Field,
  LevelBadge,
  RefreshButton,
  Select,
  Table,
  WindowField,
} from "./shared";
import { TD, errMsg, pct, searchRange } from "./util";

type GroupBy = "area" | "carrier" | "route";

// One shape for the three groupings, so they share a table.
interface Row {
  level: "alert" | "warning" | null;
  npa?: string;
  carrier?: string;
  route: string;
  attempts: number | string;
  network_failures: number | string;
  failing_numbers: number | string;
  failing_callers: number | string;
  capacity_failures: number | string;
  caller_hangups?: number | string;
  failure_rate: number | string | null;
  baseline_rate: number | string | null;
  top_causes: string | null;
  other_route?: string | null;
  other_route_rate?: number | string | null;
}

const HELP: Record<GroupBy, string> = {
  area: "Each area code on each route, compared with the same time of day on earlier days.",
  carrier:
    "Each area code split by the called number's carrier, compared with the previous 7 days. Ported numbers may show under their old carrier.",
  route:
    "Each route as a whole, compared with its previous 14 days.",
};

function fetchRows(
  groupBy: GroupBy,
  window: string,
  showAll: boolean,
  baselineDays: string,
  sigma: string,
): Promise<Row[]> {
  const params: Record<string, string> = { window };
  if (showAll) params.all = "true";
  if (groupBy === "carrier")
    return getCarrierAnomalies(params).then((r) => r.results);
  if (groupBy === "route") return getRouteLevels(params).then((r) => r.results);
  return getRouteAnomalies({ ...params, baselineDays, sigma }).then((r) =>
    r.results.map((row) => ({
      ...row,
      level: row.anomalous ? ("alert" as const) : null,
    })),
  );
}

export function OutboundTab() {
  const [groupBy, setGroupBy] = useState<GroupBy>("area");
  const [window, setWindow] = useState("1440");
  const [showAll, setShowAll] = useState(false);
  const [more, setMore] = useState(false);
  const [baselineDays, setBaselineDays] = useState("14");
  const [sigma, setSigma] = useState("3");
  // the grouping the rows were fetched for, so the columns always match them
  const [data, setData] = useState<{ groupBy: GroupBy; rows: Row[] } | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    let current = true;
    setLoading(true);
    fetchRows(groupBy, window, showAll, baselineDays, sigma)
      .then((rows) => {
        if (!current) return;
        setData({ groupBy, rows });
        setError(null);
      })
      .catch((err) => current && setError(errMsg(err)))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [groupBy, window, showAll, baselineDays, sigma]);

  useEffect(() => {
    // a filter changing is what re-runs the fetch; a slower, older answer is
    // dropped by the cleanup
    // eslint-disable-next-line react-hooks/set-state-in-effect
    return load();
  }, [load]);

  const rows = data?.rows ?? [];
  const byArea = data?.groupBy !== "route";
  const byCarrier = data?.groupBy === "carrier";
  const t = searchRange(window);

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{HELP[groupBy]}</p>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Group by">
          <Select
            value={groupBy}
            onChange={(e) => setGroupBy(e.target.value as GroupBy)}
          >
            <option value="area">Area code</option>
            <option value="carrier">Carrier</option>
            <option value="route">Whole route</option>
          </Select>
        </Field>
        <WindowField value={window} onChange={setWindow} />
        <label className="flex items-center gap-2 text-sm pb-2">
          <Switch checked={showAll} onCheckedChange={setShowAll} />
          Show all
        </label>
        <RefreshButton loading={loading} onClick={load} />
        {groupBy === "area" && (
          <Button variant="ghost" size="sm" onClick={() => setMore(!more)}>
            {more ? "Fewer options" : "More options"}
          </Button>
        )}
      </div>
      {more && groupBy === "area" && (
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Baseline days">
            <Input
              className="w-24"
              value={baselineDays}
              onChange={(e) => setBaselineDays(e.target.value)}
            />
          </Field>
          <Field label="Sigma">
            <Input
              className="w-20"
              value={sigma}
              onChange={(e) => setSigma(e.target.value)}
            />
          </Field>
        </div>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
      {!error && !loading && rows.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {showAll ? "No calls in this window." : "Nothing flagged."}
        </p>
      )}
      {rows.length > 0 && (
        <Table
          head={[
            "Level",
            ...(byArea ? ["Area code"] : []),
            ...(byCarrier ? ["Carrier"] : []),
            "Route",
            "Calls",
            "Failed",
            "Fail rate",
            "Usual",
            "Numbers / callers",
            "Trunks full",
            ...(byCarrier ? ["Caller hung up"] : []),
            "Top causes",
            ...(byArea ? ["Other route", ""] : []),
          ]}
        >
          {rows.map((r) => (
            <tr
              key={`${r.npa}-${r.carrier}-${r.route}`}
              className="border-t border-border hover:bg-accent/50"
            >
              <td className={TD}>
                <LevelBadge level={r.level} />
              </td>
              {byArea && <td className={`${TD} font-mono`}>{r.npa}</td>}
              {byCarrier && <td className={TD}>{r.carrier}</td>}
              <td className={TD}>{r.route}</td>
              <td className={TD}>{Number(r.attempts).toLocaleString()}</td>
              <td className={TD}>
                {Number(r.network_failures).toLocaleString()}
              </td>
              <td className={TD}>{pct(r.failure_rate)}</td>
              <td className={TD}>{pct(r.baseline_rate)}</td>
              <td className={TD}>
                {r.failing_numbers} / {r.failing_callers}
              </td>
              <td className={TD}>
                {Number(r.capacity_failures).toLocaleString()}
              </td>
              {byCarrier && <td className={TD}>{r.caller_hangups}</td>}
              <td className={`${TD} text-xs`}>{r.top_causes || "—"}</td>
              {byArea && (
                <>
                  <td className={TD}>
                    {r.other_route
                      ? `${r.other_route} ${pct(r.other_route_rate)}`
                      : "—"}
                  </td>
                  <td className={TD}>
                    <CallsLink search={{ called: `1${r.npa}`, t }} />
                  </td>
                </>
              )}
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
