import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useLabelRules } from "@/hooks/useLabelRules";
import {
  getAlertRules,
  createAlertRule,
  updateAlertRule,
  deleteAlertRule,
  checkAlerts,
  type AlertRule,
  type AlertRuleType,
  type AlertDirection,
  type AlertQualityMetric,
  type AlertCheckResult,
} from "@/api/client";
import {
  DIRECTION_TYPES,
  LABEL_REQUIRED_TYPES,
  LABEL_SCOPABLE_TYPES,
  METRIC_LABELS,
  MIN_CALLS_TYPES,
  TYPE_LABELS,
  currentValue,
  formatThreshold,
  thresholdHint,
} from "./alertRules";

interface RuleFormState {
  name: string;
  type: AlertRuleType;
  window: string;
  threshold: string;
  labelId: string;
  direction: AlertDirection;
  metric: AlertQualityMetric;
  minCalls: string;
}

const EMPTY_FORM: RuleFormState = {
  name: "",
  type: "volume_spike",
  window: "1h",
  threshold: "2",
  labelId: "",
  direction: "above",
  metric: "mos",
  minCalls: "1",
};

const WINDOW_RE = /^\d+[mhdw]$/;

export function AlertRules() {
  const { rules: labelRules } = useLabelRules();
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<RuleFormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [results, setResults] = useState<AlertCheckResult[]>([]);
  const [checkError, setCheckError] = useState<string | null>(null);

  const loadRules = useCallback(() => {
    setLoading(true);
    getAlertRules()
      .then((res) => {
        setRules(res.rules);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : String(err));
        setLoading(false);
      });
  }, []);

  const runCheck = useCallback(() => {
    checkAlerts()
      .then((res) => {
        setResults(res.results);
        setCheckError(null);
      })
      .catch((err) => {
        setCheckError(err instanceof Error ? err.message : String(err));
      });
  }, []);

  useEffect(() => {
    // `loading` already starts true; this mount-time call is what the lint
    // rule below is about.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadRules();
    runCheck();
  }, [loadRules, runCheck]);

  const windowValid = WINDOW_RE.test(form.window.trim());
  const thresholdNum = Number(form.threshold);
  const thresholdValid = Number.isFinite(thresholdNum) && thresholdNum > 0;
  const labelValid =
    !LABEL_REQUIRED_TYPES.includes(form.type) || form.labelId !== "";
  const hasMinCalls = MIN_CALLS_TYPES.includes(form.type);
  const minCallsNum = Number(form.minCalls);
  const minCallsValid =
    !hasMinCalls || (Number.isInteger(minCallsNum) && minCallsNum >= 1);
  const canSave =
    form.name.trim() !== "" &&
    windowValid &&
    thresholdValid &&
    labelValid &&
    minCallsValid;

  const startEdit = (rule: AlertRule) => {
    setEditingId(rule.id);
    setForm({
      name: rule.name,
      type: rule.type,
      window: rule.window,
      threshold: String(rule.threshold),
      labelId: rule.labelId ?? "",
      direction: rule.direction,
      metric: rule.metric ?? "mos",
      minCalls: String(rule.minCalls),
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleSave = () => {
    if (!canSave) return;
    const payload = {
      name: form.name.trim(),
      type: form.type,
      window: form.window.trim(),
      threshold: thresholdNum,
      direction: form.direction,
      labelId: form.labelId || null,
      metric: form.metric,
      minCalls: hasMinCalls ? minCallsNum : 1,
    };
    const action = editingId
      ? updateAlertRule(editingId, payload)
      : createAlertRule({ ...payload, enabled: true });
    action
      .then(() => {
        setSaveError(null);
        cancelEdit();
        loadRules();
        runCheck();
      })
      .catch((err) =>
        setSaveError(err instanceof Error ? err.message : "Save failed."),
      );
  };

  const toggleRule = (rule: AlertRule) => {
    updateAlertRule(rule.id, { enabled: !rule.enabled })
      .then(() => {
        loadRules();
        runCheck();
      })
      .catch((err) =>
        setSaveError(err instanceof Error ? err.message : "Update failed."),
      );
  };

  const removeRule = (id: string) => {
    deleteAlertRule(id)
      .then(() => {
        if (editingId === id) cancelEdit();
        loadRules();
        runCheck();
      })
      .catch((err) =>
        setSaveError(err instanceof Error ? err.message : "Delete failed."),
      );
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        A rule over its limit appears under Needs attention.
      </p>
      {checkError && (
        <p className="text-sm text-destructive">
          Couldn't check the rules: {checkError}
        </p>
      )}
      {error && (
        <div className="rounded-lg bg-destructive/10 p-3 text-destructive text-sm">
          Couldn't load alert rules from the server: {error}
        </div>
      )}
      {saveError && (
        <div className="rounded-lg bg-destructive/10 p-3 text-destructive text-sm">
          {saveError}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading rules…</p>
      ) : (
        <div className="space-y-2">
          {rules.map((rule) => {
            const result = results.find((r) => r.id === rule.id);
            return (
            <div
              key={rule.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Switch
                  checked={rule.enabled}
                  onCheckedChange={() => toggleRule(rule)}
                />
                <span className="text-sm font-medium truncate">
                  {rule.name}
                </span>
                <span className="text-xs text-muted-foreground truncate">
                  {TYPE_LABELS[rule.type]} · {rule.window} ·{" "}
                  {formatThreshold(rule)}
                  {rule.labelId &&
                    ` · ${labelRules.find((l) => l.id === rule.labelId)?.label ?? "label"}`}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {result && (
                  <span
                    className={`text-xs ${result.triggered ? "font-medium text-destructive" : "text-muted-foreground"}`}
                  >
                    {result.triggered ? "Over limit" : "OK"}:{" "}
                    {currentValue(result)}
                  </span>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => startEdit(rule)}
                >
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeRule(rule.id)}
                >
                  Delete
                </Button>
              </div>
            </div>
            );
          })}
          {rules.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No alert rules yet. Add one below — for example, a Volume
              Spike rule with a 1h window and 2x threshold.
            </p>
          )}
        </div>
      )}

      <div className="rounded-lg border border-border p-4 space-y-3">
        <h3 className="text-sm font-semibold">
          {editingId ? "Edit Rule" : "Add Rule"}
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Name
            </label>
            <Input
              value={form.name}
              onChange={(e) =>
                setForm((f) => ({ ...f, name: e.target.value }))
              }
              placeholder="e.g. Overnight volume spike"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Type
            </label>
            <select
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={form.type}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  type: e.target.value as AlertRuleType,
                }))
              }
            >
              <option value="volume_spike">Volume Spike</option>
              <option value="failure_rate">Failure Rate</option>
              <option value="label_volume">Label Volume</option>
              <option value="long_call">Long Call</option>
              <option value="quality_degradation">Quality Degradation</option>
              <option value="failed_call">Failed Calls</option>
            </select>
          </div>
          {form.type === "quality_degradation" && (
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">
                Metric
              </label>
              <select
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.metric}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    metric: e.target.value as AlertQualityMetric,
                  }))
                }
              >
                {(Object.keys(METRIC_LABELS) as AlertQualityMetric[]).map(
                  (m) => (
                    <option key={m} value={m}>
                      {METRIC_LABELS[m]}
                    </option>
                  ),
                )}
              </select>
            </div>
          )}
          {(LABEL_REQUIRED_TYPES.includes(form.type) ||
            LABEL_SCOPABLE_TYPES.includes(form.type)) && (
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">
                {LABEL_REQUIRED_TYPES.includes(form.type)
                  ? "Label"
                  : "Scope to Label (optional)"}
              </label>
              <select
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.labelId}
                onChange={(e) =>
                  setForm((f) => ({ ...f, labelId: e.target.value }))
                }
                aria-invalid={!labelValid}
              >
                <option value="">
                  {LABEL_REQUIRED_TYPES.includes(form.type)
                    ? "Select a label…"
                    : "None (org-wide)"}
                </option>
                {labelRules.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          )}
          {DIRECTION_TYPES.includes(form.type) && (
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">
                Direction
              </label>
              <select
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.direction}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    direction: e.target.value as AlertDirection,
                  }))
                }
              >
                <option value="above">At or above threshold</option>
                <option value="below">At or below threshold (drop)</option>
              </select>
            </div>
          )}
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Window
            </label>
            <Input
              value={form.window}
              onChange={(e) =>
                setForm((f) => ({ ...f, window: e.target.value }))
              }
              placeholder="e.g. 15m, 1h, 1d"
              aria-invalid={!windowValid}
            />
            {!windowValid && (
              <p className="text-xs text-destructive mt-1">
                Must look like 15m, 1h, 1d, 1w.
              </p>
            )}
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Threshold
            </label>
            <Input
              type="number"
              min="0"
              step="any"
              value={form.threshold}
              onChange={(e) =>
                setForm((f) => ({ ...f, threshold: e.target.value }))
              }
              aria-invalid={!thresholdValid}
            />
          </div>
          {hasMinCalls && (
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">
                Minimum calls
              </label>
              <Input
                type="number"
                min="1"
                step="1"
                value={form.minCalls}
                onChange={(e) =>
                  setForm((f) => ({ ...f, minCalls: e.target.value }))
                }
                aria-invalid={!minCallsValid}
              />
            </div>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {thresholdHint(form.type, form.direction, form.metric)}
        </p>
        <div className="flex items-center gap-2">
          <Button size="sm" disabled={!canSave} onClick={handleSave}>
            {editingId ? "Save Changes" : "Add Rule"}
          </Button>
          {editingId && (
            <Button variant="outline" size="sm" onClick={cancelEdit}>
              Cancel
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
