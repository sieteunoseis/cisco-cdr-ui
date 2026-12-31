import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatDuration } from "@/lib/format";
import {
  getAlertBreakdown,
  type AlertBreakdownEntry,
  type AlertQualityMetric,
  type AlertRuleType,
  type LongCallEntry,
} from "@/api/client";
import { CALL_LIST_TYPES, formatMetricValue } from "./alertRules";
import { errMsg } from "./util";

interface BreakdownListProps {
  title: string;
  type: AlertRuleType;
  entries: AlertBreakdownEntry[];
  onNumberClick: (number: string) => void;
}

function BreakdownList({
  title,
  type,
  entries,
  onNumberClick,
}: BreakdownListProps) {
  return (
    <div>
      <h4 className="text-xs font-semibold text-muted-foreground mb-1.5">
        {title}
      </h4>
      {entries.length === 0 ? (
        <p className="text-xs text-muted-foreground">No data.</p>
      ) : (
        <ul className="space-y-1">
          {entries.map((e) => (
            <li
              key={e.number}
              className="flex items-center justify-between text-xs"
            >
              <button
                type="button"
                onClick={() => onNumberClick(e.number)}
                className="font-mono text-primary hover:underline text-left"
                title="View calls for this number"
              >
                {e.number}
              </button>
              <span className="text-muted-foreground shrink-0 ml-2">
                {type === "volume_spike" &&
                  `${e.current} now (+${e.delta} vs ${e.prior} prior)`}
                {type === "failure_rate" &&
                  `${e.failed}/${e.total} failed (${e.rate}%)`}
                {type === "label_volume" && `${e.count} calls`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface LongCallListProps {
  calls: LongCallEntry[];
  metric?: AlertQualityMetric | null;
  onCallClick: (callId: string, callManagerId: string) => void;
}

function LongCallList({ calls, metric, onCallClick }: LongCallListProps) {
  if (calls.length === 0) {
    return <p className="text-xs text-muted-foreground">No data.</p>;
  }
  return (
    <ul className="space-y-1 sm:col-span-2">
      {calls.map((c) => (
        <li key={c.callId}>
          <button
            type="button"
            onClick={() => onCallClick(c.callId, c.callManagerId)}
            className="w-full flex items-center justify-between text-xs rounded px-1 py-0.5 hover:bg-accent text-left"
            title="View this call"
          >
            <span className="font-mono text-primary">
              {c.callingNumber ?? "—"}
              <span className="text-muted-foreground mx-1">→</span>
              {c.calledNumber ?? "—"}
            </span>
            <span className="text-muted-foreground shrink-0 ml-2">
              {c.causeValue !== undefined
                ? `${new Date(c.datetimeOrigination).toLocaleString()} · ${
                    c.origDevice ?? "—"
                  } · ${c.causeDescription ?? `Cause ${c.causeValue}`}`
                : metric
                  ? formatMetricValue(metric, c.metricValue ?? 0)
                  : formatDuration(c.durationSeconds ?? 0)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

// The numbers or calls behind a triggered alert rule.
export function AlertBreakdown({
  id,
  type,
  metric,
}: {
  id: string;
  type: AlertRuleType;
  metric?: AlertQualityMetric | null;
}) {
  const navigate = useNavigate();
  const [data, setData] = useState<{
    byCalling?: AlertBreakdownEntry[];
    byCalled?: AlertBreakdownEntry[];
    calls?: LongCallEntry[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getAlertBreakdown(id)
      .then(setData)
      .catch((err) => setError(errMsg(err)));
  }, [id]);

  const search = (n: string) => navigate(`/?q=${encodeURIComponent(n)}`);
  return (
    <div className="mt-2 grid grid-cols-1 gap-4 rounded-lg border border-border p-3 sm:grid-cols-2">
      {error && <p className="text-xs text-destructive">{error}</p>}
      {!error && !data && (
        <p className="text-xs text-muted-foreground">Loading…</p>
      )}
      {data && CALL_LIST_TYPES.includes(type) && (
        <LongCallList
          calls={data.calls ?? []}
          metric={type === "quality_degradation" ? metric : null}
          onCallClick={(callId, cm) => navigate(`/call/${callId}?cm=${cm}`)}
        />
      )}
      {data && !CALL_LIST_TYPES.includes(type) && (
        <>
          <BreakdownList
            title="Top calling numbers"
            type={type}
            entries={data.byCalling ?? []}
            onNumberClick={search}
          />
          <BreakdownList
            title="Top called numbers"
            type={type}
            entries={data.byCalled ?? []}
            onNumberClick={search}
          />
        </>
      )}
    </div>
  );
}
