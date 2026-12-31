import { useCallback, useEffect, useState } from "react";
import { getInboundChecks, type InboundChecks } from "@/api/client";
import {
  CallsLink,
  LevelBadge,
  RefreshButton,
  Table,
  WindowField,
} from "./shared";
import { TD, errMsg, pct, searchRange } from "./util";

export function InboundTab() {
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
    // the window changing is what re-runs the fetch
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const t = searchRange(window);

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Calls coming in on each trunk, compared with the other trunks for the
        same kind of caller. Rapid retries of one call count once.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <WindowField value={window} onChange={setWindow} />
        <RefreshButton loading={loading} onClick={load} />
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
                <CallsLink search={{ calling: r.caller_label, device: r.device_term, t, }} />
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
                <CallsLink search={{ called: r.number, t }} />
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
