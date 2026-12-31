import { useCallback } from "react";
import { getRepeatFailures } from "@/api/client";
import { useFetch } from "@/hooks/useFetch";
import { CallsLink, RefreshButton, Table } from "./shared";
import { TD, searchRange } from "./util";

export function RepeatsTab({ window }: { window: string }) {
  const { data, loading, error, reload } = useFetch(
    useCallback(() => getRepeatFailures(window), [window]),
  );
  const t = searchRange(window);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <RefreshButton loading={loading} onClick={reload} />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}

      <h3 className="text-sm font-medium">Dead numbers still being dialed</h3>
      <p className="text-sm text-muted-foreground">
        Outside numbers that came back as not in service 5 or more times and
        were never answered. Correct or remove them where they are stored.
      </p>
      {data?.dead_numbers.length === 0 && (
        <p className="text-sm text-muted-foreground">None in this window.</p>
      )}
      {data && data.dead_numbers.length > 0 && (
        <Table
          head={[
            "Number",
            "Calls",
            "Callers",
            "Mostly from",
            "Route",
            "Last call",
            "",
          ]}
        >
          {data.dead_numbers.map((r) => (
            <tr
              key={r.number}
              className="border-t border-border hover:bg-accent/50"
            >
              <td className={`${TD} font-mono`}>{r.number}</td>
              <td className={TD}>{r.calls.toLocaleString()}</td>
              <td className={TD}>{r.callers}</td>
              <td className={TD}>{r.top_caller || "—"}</td>
              <td className={TD}>{r.routes}</td>
              <td className={TD}>{new Date(r.last_seen).toLocaleString()}</td>
              <td className={TD}>
                <CallsLink search={{ called: r.number, t }} />
              </td>
            </tr>
          ))}
        </Table>
      )}

      <h3 className="pt-2 text-sm font-medium">
        Lines placing calls with nothing dialed
      </h3>
      <p className="text-sm text-muted-foreground">
        Over and over, the call ends before any digits arrive. Check for a phone
        off the hook, a stuck key or a wiring fault.
      </p>
      {data?.undialed_lines.length === 0 && (
        <p className="text-sm text-muted-foreground">None in this window.</p>
      )}
      {data && data.undialed_lines.length > 0 && (
        <Table head={["Line", "Device", "Calls", "Last call", ""]}>
          {data.undialed_lines.map((r) => (
            <tr
              key={r.device}
              className="border-t border-border hover:bg-accent/50"
            >
              <td className={`${TD} font-mono`}>{r.line || "—"}</td>
              <td className={`${TD} font-mono text-xs`}>{r.device}</td>
              <td className={TD}>{r.calls.toLocaleString()}</td>
              <td className={TD}>{new Date(r.last_seen).toLocaleString()}</td>
              <td className={TD}>
                <CallsLink search={{ device: r.device, t }} />
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
