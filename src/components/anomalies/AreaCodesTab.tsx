import { useCallback, useState } from "react";
import { Input } from "@/components/ui/input";
import { getRouteStats } from "@/api/client";
import { useFetch } from "@/hooks/useFetch";
import { CallsLink, RefreshButton, Table } from "./shared";
import { TD, searchRange } from "./util";

export function AreaCodesTab({ window }: { window: string }) {
  const [npa, setNpa] = useState("");
  const last = searchRange(window);
  const { data, loading, error, reload } = useFetch(
    useCallback(
      () => getRouteStats({ last, limit: "500", ...(npa ? { npa } : {}) }),
      [last, npa],
    ),
  );
  const rows = data?.results ?? [];

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        All outside calls by area code and route, whether or not anything is
        wrong.
      </p>
      <div className="flex flex-wrap items-end gap-3">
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
        <RefreshButton loading={loading} onClick={reload} />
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
