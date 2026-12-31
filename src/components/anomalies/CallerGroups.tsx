import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  deleteCallerGroup,
  getCallerGroups,
  saveCallerGroup,
  type CallerGroup,
} from "@/api/client";
import { Field, Table } from "./shared";
import { TD, errMsg } from "./util";

const EMPTY: CallerGroup = { name: "", pattern: "" };

export function CallerGroups() {
  const [groups, setGroups] = useState<CallerGroup[] | null>(null);
  const [form, setForm] = useState<CallerGroup>(EMPTY);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    getCallerGroups()
      .then((r) => {
        setGroups(r.groups);
        setError(null);
      })
      .catch((err) => setError(errMsg(err)));
  }, []);

  useEffect(load, [load]);

  const save = () => {
    saveCallerGroup(form)
      .then(() => {
        setForm(EMPTY);
        load();
      })
      .catch((err) => setError(errMsg(err)));
  };

  const remove = (name: string) => {
    deleteCallerGroup(name)
      .then(load)
      .catch((err) => setError(errMsg(err)));
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        A system that calls out on several lines, such as a fax server, can
        count as one caller, so its retries do not look like a problem many
        people are having. Changes apply to new calls.
      </p>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Name">
          <Input
            className="w-44"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="e.g. Fax server"
          />
        </Field>
        <Field label="Calling device pattern (regex)">
          <Input
            className="w-64 font-mono"
            value={form.pattern}
            onChange={(e) =>
              setForm((f) => ({ ...f, pattern: e.target.value }))
            }
            placeholder="e.g. ^FAX-TRUNK"
          />
        </Field>
        <Button
          size="sm"
          onClick={save}
          disabled={!form.name.trim() || !form.pattern.trim()}
        >
          {groups?.some((g) => g.name === form.name.trim())
            ? "Save group"
            : "Add group"}
        </Button>
      </div>
      <Table head={["Name", "Pattern", ""]}>
        {groups?.map((g) => (
          <tr key={g.name} className="border-t border-border hover:bg-accent/50">
            <td className={TD}>{g.name}</td>
            <td className={`${TD} font-mono text-xs`}>{g.pattern}</td>
            <td className={`${TD} text-right`}>
              <Button variant="ghost" size="sm" onClick={() => setForm(g)}>
                Edit
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive"
                onClick={() => remove(g.name)}
              >
                Delete
              </Button>
            </td>
          </tr>
        ))}
        {!groups?.length && (
          <tr>
            <td className={`${TD} text-muted-foreground`} colSpan={3}>
              {groups ? "No groups yet." : error ? "Not loaded." : "Loading…"}
            </td>
          </tr>
        )}
      </Table>
    </div>
  );
}
