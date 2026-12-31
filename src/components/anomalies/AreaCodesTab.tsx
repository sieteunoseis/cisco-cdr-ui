import { useCallback, useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { getRouteStats, type RouteStatsRow } from "@/api/client";
import { CallsLink, RefreshButton, Select, Table } from "./shared";
import { TD, errMsg } from "./util";

export function AreaCodesTab() {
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
    // is intentional (same pattern as InboundTab).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        All outside calls by area code and route, whether or not anything is
        wrong.
      </p>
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
        <RefreshButton loading={loading} onClick={load} />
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
                <CallsLink search={{ called: `1${r.npa}`, t: last }} />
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
