import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatRelativeTime } from "@/lib/format";
import {
  getRouteStatsStatus,
  requestRouteRebuild,
  type RouteStatsStatus,
} from "@/api/client";
import { errMsg } from "./util";

export function RollupStatus() {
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
    <div className="text-sm space-y-2">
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
            Runs by itself after route rules or cause classes change. It can
            take a couple of hours, and new calls are not added until it is
            done.
          </span>
        </div>
        {notice && <p className="text-xs text-muted-foreground">{notice}</p>}
    </div>
  );
}
