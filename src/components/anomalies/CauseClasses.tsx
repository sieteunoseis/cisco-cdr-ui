import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  getCauseClasses,
  setCauseClass,
  deleteCauseClass,
  type CauseClass,
  type CauseClassName,
} from "@/api/client";
import { Select, Table } from "./shared";
import { TD, errMsg } from "./util";

const CLASS_HELP: Record<CauseClassName, string> = {
  normal: "Normal clearing (caller hung up before answer)",
  user: "Far end busy / no answer / number not in service — not a network problem",
  capacity: "No circuit / congestion — our trunks are full",
  network: "Everything else — counts toward anomaly alerts",
};

export function CauseClasses() {
  const [classes, setClasses] = useState<CauseClass[]>([]);
  const [cause, setCause] = useState("");
  const [cls, setCls] = useState<CauseClassName>("user");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    getCauseClasses()
      .then((r) => {
        setClasses(r.classes);
        setError(null);
      })
      .catch((err) => setError(errMsg(err)));
  }, []);

  useEffect(load, [load]);

  const save = () => {
    setCauseClass(Number(cause), cls)
      .then(() => {
        setCause("");
        load();
      })
      .catch((err) => setError(errMsg(err)));
  };

  const remove = (c: number) => {
    deleteCauseClass(c)
      .then(load)
      .catch((err) => setError(errMsg(err)));
  };

  return (
    <div className="space-y-4">
      <ul className="text-sm text-muted-foreground list-disc pl-5">
        {(Object.keys(CLASS_HELP) as CauseClassName[]).map((k) => (
          <li key={k}>
            <strong className="text-foreground">{k}</strong>: {CLASS_HELP[k]}
          </li>
        ))}
        <li>Unlisted cause codes are treated as network.</li>
      </ul>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">
            Cause code
          </label>
          <Input
            className="w-28"
            type="number"
            value={cause}
            onChange={(e) => setCause(e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">
            Class
          </label>
          <Select
            value={cls}
            onChange={(e) => setCls(e.target.value as CauseClassName)}
          >
            <option value="normal">normal</option>
            <option value="user">user</option>
            <option value="capacity">capacity</option>
            <option value="network">network</option>
          </Select>
        </div>
        <Button size="sm" onClick={save} disabled={cause === ""}>
          Set class
        </Button>
      </div>
      <Table head={["Cause", "Description", "Class", ""]}>
        {classes.map((c) => (
          <tr
            key={c.cause}
            className="border-t border-border hover:bg-accent/50"
          >
            <td className={`${TD} font-mono`}>{c.cause}</td>
            <td className={TD}>{c.description || "—"}</td>
            <td className={TD}>
              <Badge
                variant={c.class === "network" ? "destructive" : "secondary"}
              >
                {c.class}
              </Badge>
            </td>
            <td className={`${TD} text-right`}>
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive"
                onClick={() => remove(c.cause)}
              >
                Remove
              </Button>
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
