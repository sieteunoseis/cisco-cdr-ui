import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  dismissStoppedTrunks,
  getAttention,
  type AttentionItem,
} from "@/api/client";
import { useFetch } from "@/hooks/useFetch";
import { AlertBreakdown } from "./AlertBreakdown";
import { CallsLink, LevelBadge, RefreshButton } from "./shared";
import { errMsg, windowLabel } from "./util";

function Item({
  item,
  onDismissed,
}: {
  item: AttentionItem;
  onDismissed: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dismiss = (devices: string[]) => {
    if (
      !confirm(
        `Take this off the list for everyone until a call is carried again?\n\n${devices.join("\n")}`,
      )
    )
      return;
    dismissStoppedTrunks(devices).then(onDismissed, (err) =>
      setError(errMsg(err)),
    );
  };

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
        {item.dismiss && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => dismiss(item.dismiss!)}
          >
            Dismiss
          </Button>
        )}
        {item.search && !item.tab && <CallsLink search={item.search} />}
      </div>
      {error && <p className="text-destructive">{error}</p>}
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

export function AttentionCard({ window }: { window: string }) {
  const { data, loading, error, reload } = useFetch(
    useCallback(() => getAttention(window), [window]),
  );
  const items = data?.results;
  const failed = data?.errors ?? [];

  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <CardTitle className="text-base">
          Needs attention{" "}
          <span className="font-normal text-muted-foreground">
            (last {windowLabel(window)})
          </span>
        </CardTitle>
        <RefreshButton loading={loading} onClick={reload} />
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
              <Item
                key={item.rule_id ?? item.title}
                item={item}
                onDismissed={reload}
              />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
