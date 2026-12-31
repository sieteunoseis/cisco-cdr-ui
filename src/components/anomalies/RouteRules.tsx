import { useCallback, useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  getRouteRules,
  createRouteRule,
  updateRouteRule,
  deleteRouteRule,
  getRouteDevices,
  type RouteRule,
  type RouteRuleInput,
  type RouteDevice,
} from "@/api/client";
import { Table } from "./shared";
import { TD, errMsg } from "./util";

const EMPTY_RULE: RouteRuleInput = {
  name: "",
  pattern: "",
  priority: 100,
  exclude: false,
  enabled: true,
};

export function RouteRules() {
  const [rules, setRules] = useState<RouteRule[] | null>(null);
  const [devices, setDevices] = useState<RouteDevice[] | null>(null);
  const [form, setForm] = useState<RouteRuleInput>(EMPTY_RULE);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    // Separate requests: the device list scans a day of CDRs and is much
    // slower than the rules, so it must not hold them back.
    getRouteRules()
      .then((r) => setRules(r.rules))
      .catch((err) => setError(errMsg(err)));
    getRouteDevices("1d")
      .then((d) => setDevices(d.devices))
      .catch((err) => setError(errMsg(err)));
  }, []);

  useEffect(load, [load]);

  const save = () => {
    const op = editingId
      ? updateRouteRule(editingId, form)
      : createRouteRule(form);
    op.then(() => {
      setForm(EMPTY_RULE);
      setEditingId(null);
      setError(null);
      load();
    }).catch((err) => setError(errMsg(err)));
  };

  const edit = (r: RouteRule) => {
    setEditingId(r.id);
    setForm({
      name: r.name,
      pattern: r.pattern,
      priority: r.priority,
      exclude: r.exclude,
      enabled: r.enabled,
    });
  };

  const remove = (id: string) => {
    deleteRouteRule(id)
      .then(() => {
        setError(null);
        load();
      })
      .catch((err) => setError(errMsg(err)));
  };

  const prefill = (d: RouteDevice) => {
    setEditingId(null);
    const escaped = d.device.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    setForm({ ...EMPTY_RULE, name: d.default_route, pattern: `^${escaped}$` });
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Rules map a call's destination device (gateway port or SIP trunk) to a
        route name. Lowest priority wins; patterns are case-insensitive regular
        expressions. Gateways are counted by host name with no rule; SIP trunks
        are only counted when a rule names them. Exclude rules drop tie lines
        and other non-PSTN paths.
      </p>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Card>
        <CardContent className="pt-4 flex flex-wrap items-end gap-3">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Route name
            </label>
            <Input
              className="w-44"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Carrier SIP"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Device pattern (regex)
            </label>
            <Input
              className="w-64 font-mono"
              value={form.pattern}
              onChange={(e) =>
                setForm((f) => ({ ...f, pattern: e.target.value }))
              }
              placeholder="e.g. ^SBC-CARRIER"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Priority
            </label>
            <Input
              className="w-24"
              type="number"
              value={form.priority}
              onChange={(e) =>
                setForm((f) => ({ ...f, priority: Number(e.target.value) }))
              }
            />
          </div>
          <label className="flex items-center gap-2 text-sm pb-2">
            <Switch
              checked={form.exclude}
              onCheckedChange={(v) => setForm((f) => ({ ...f, exclude: v }))}
            />
            Exclude
          </label>
          <label className="flex items-center gap-2 text-sm pb-2">
            <Switch
              checked={form.enabled}
              onCheckedChange={(v) => setForm((f) => ({ ...f, enabled: v }))}
            />
            Enabled
          </label>
          <Button
            size="sm"
            onClick={save}
            disabled={!form.name.trim() || !form.pattern.trim()}
          >
            {editingId ? "Save rule" : "Add rule"}
          </Button>
          {editingId && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_RULE);
              }}
            >
              Cancel
            </Button>
          )}
        </CardContent>
      </Card>

      <Table head={["Priority", "Route", "Pattern", "Exclude", "Enabled", ""]}>
        {rules?.map((r) => (
          <tr key={r.id} className="border-t border-border hover:bg-accent/50">
            <td className={TD}>{r.priority}</td>
            <td className={TD}>{r.name}</td>
            <td className={`${TD} font-mono text-xs`}>{r.pattern}</td>
            <td className={TD}>{r.exclude ? "Yes" : ""}</td>
            <td className={TD}>{r.enabled ? "Yes" : "No"}</td>
            <td className={`${TD} text-right`}>
              <Button variant="ghost" size="sm" onClick={() => edit(r)}>
                Edit
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive"
                onClick={() => remove(r.id)}
              >
                Delete
              </Button>
            </td>
          </tr>
        ))}
        {!rules?.length && (
          <tr>
            <td className={`${TD} text-muted-foreground`} colSpan={6}>
              {rules ? "No rules yet." : error ? "Not loaded." : "Loading…"}
            </td>
          </tr>
        )}
      </Table>

      <div>
        <h3 className="text-sm font-medium mb-2">
          Off-net destination devices (last 24 hours)
        </h3>
        <Table head={["Device", "Calls", "Route", "Counted", ""]}>
          {devices?.map((d) => (
            <tr
              key={d.device}
              className="border-t border-border hover:bg-accent/50"
            >
              <td className={`${TD} font-mono text-xs`}>{d.device}</td>
              <td className={TD}>{d.calls.toLocaleString()}</td>
              <td className={TD}>
                {d.excluded ? (
                  <Badge variant="outline">excluded</Badge>
                ) : (
                  (d.rule_route ?? d.default_route)
                )}
              </td>
              <td className={TD}>
                {d.counted ? (
                  <Badge variant="secondary">counted</Badge>
                ) : (
                  <span className="text-muted-foreground text-xs">no</span>
                )}
              </td>
              <td className={`${TD} text-right`}>
                <Button variant="ghost" size="sm" onClick={() => prefill(d)}>
                  Add rule
                </Button>
              </td>
            </tr>
          ))}
          {!devices?.length && (
            <tr>
              <td className={`${TD} text-muted-foreground`} colSpan={5}>
                {devices
                  ? "No off-net calls in the last 24 hours."
                  : error
                    ? "Not loaded."
                    : "Loading…"}
              </td>
            </tr>
          )}
        </Table>
      </div>
    </div>
  );
}
