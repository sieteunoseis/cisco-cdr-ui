import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getAttention, type AttentionItem } from "@/api/client";
import { AlertBreakdown } from "./AlertBreakdown";
import { CallsLink, LevelBadge, RefreshButton } from "./shared";
import { errMsg } from "./util";

function Item({ item }: { item: AttentionItem }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="py-2 first:pt-0 last:pb-0">
      <div className="flex items-center gap-3">
        <span className="w-16 shrink-0">
          <LevelBadge level={item.level} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium">{item.title}</p>
          <p className="break-words text-muted-foreground">
            {item.detail}
            {item.since &&
              ` Last call: ${new Date(item.since).toLocaleString()}.`}
          </p>
          {item.links && item.links.length > 1 && (
            <p className="flex flex-wrap gap-x-3 break-all">
              <span className="text-xs text-muted-foreground">Last calls:</span>
              {item.links.map((link) => (
                <CallsLink key={link.label} {...link} />
              ))}
            </p>
          )}
        </div>
        {item.rule_id && (
          <Button variant="ghost" size="sm" onClick={() => setOpen(!open)}>
            {open ? "Hide" : "Show"}
          </Button>
        )}
        {item.tab && (
          <Link
            className="text-primary underline-offset-4 hover:underline text-xs"
            to={`?tab=${item.tab}`}
          >
            Details
          </Link>
        )}
        {item.links?.length === 1 && (
          <span className="whitespace-nowrap">
            <CallsLink {...item.links[0]} />
          </span>
        )}
        {item.search && !item.tab && <CallsLink search={item.search} />}
      </div>
      {open && item.rule_id && item.rule_type && (
        <AlertBreakdown
          id={item.rule_id}
          type={item.rule_type}
          metric={item.metric}
        />
      )}
    </li>
  );
}

export function AttentionCard() {
  const [items, setItems] = useState<AttentionItem[] | null>(null);
  const [failed, setFailed] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    getAttention()
      .then((r) => {
        setItems(r.results);
        setFailed(r.errors ?? []);
        setError(null);
      })
      .catch((err) => setError(errMsg(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <CardTitle className="text-base">
          Needs attention{" "}
          <span className="font-normal text-muted-foreground">
            (last 24 hours)
          </span>
        </CardTitle>
        <RefreshButton loading={loading} onClick={load} />
      </CardHeader>
      <CardContent className="text-sm">
        {error && <p className="text-destructive">{error}</p>}
        {failed.length > 0 && (
          <p className="mb-2 text-destructive">
            Some checks could not run, so this list may be incomplete:{" "}
            {failed.join(", ")}.
          </p>
        )}
        {!error && !items && <p className="text-muted-foreground">Checking…</p>}
        {items?.length === 0 && failed.length === 0 && (
          <p className="text-muted-foreground">Nothing flagged.</p>
        )}
        {items && items.length > 0 && (
          <ul className="divide-y divide-border">
            {items.map((item) => (
              <Item key={item.rule_id ?? item.title} item={item} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
