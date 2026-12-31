import { useCallback, useEffect, useState } from "react";
import { getRepeatFailures, type RepeatFailures } from "@/api/client";
import { CallsLink, RefreshButton, Table, WindowField } from "./shared";
import { TD, errMsg, searchRange } from "./util";

export function RepeatsTab() {
  const [window, setWindow] = useState("1440");
  const [data, setData] = useState<RepeatFailures | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    getRepeatFailures(window)
      .then((r) => {
        setData(r);
        setError(null);
      })
      .catch((err) => setError(errMsg(err)))
      .finally(() => setLoading(false));
  }, [window]);

  useEffect(() => {
    // the window changing is what re-runs the fetch
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const t = searchRange(window);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <WindowField value={window} onChange={setWindow} />
        <RefreshButton loading={loading} onClick={load} />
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
          head={["Number", "Calls", "Callers", "Mostly from", "Route", "Last call", ""]}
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
        Over and over, the call ends before any digits arrive. Check for a
        phone off the hook, a stuck key or a wiring fault.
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
