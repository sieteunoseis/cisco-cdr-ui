import { ChevronDown } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WINDOWS, callsLink } from "./util";

const TH = "px-3 py-2 text-left font-medium whitespace-nowrap";

export function Select({
  className = "",
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={`relative ${className}`}>
      <select
        {...props}
        className="h-8 w-full appearance-none rounded-lg border border-input bg-background pl-3 pr-9 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      />
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}

export function Table({
  head,
  children,
}: {
  head: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border overflow-auto max-h-[600px]">
      <table className="text-sm w-full">
        <thead className="bg-muted sticky top-0 z-10">
          <tr>
            {head.map((h) => (
              <th key={h} className={TH}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function LevelBadge({ level }: { level: "alert" | "warning" | null }) {
  if (level === "alert") return <Badge variant="destructive">Alert</Badge>;
  if (level === "warning") return <Badge variant="secondary">Warning</Badge>;
  return <>—</>;
}

export function CallsLink({
  search,
  label = "Calls",
}: {
  search: Record<string, string | null | undefined>;
  label?: string;
}) {
  return (
    <Link
      className="text-primary underline-offset-4 hover:underline text-xs"
      to={callsLink(search)}
    >
      {label}
    </Link>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-xs text-muted-foreground mb-1 block">{label}</span>
      {children}
    </label>
  );
}

export function WindowField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label="Window">
      <Select value={value} onChange={(e) => onChange(e.target.value)}>
        {WINDOWS.map(([minutes, label]) => (
          <option key={minutes} value={minutes}>
            {label}
          </option>
        ))}
      </Select>
    </Field>
  );
}

export function RefreshButton({
  loading,
  onClick,
}: {
  loading: boolean;
  onClick: () => void;
}) {
  return (
    <Button variant="outline" size="sm" onClick={onClick} disabled={loading}>
      {loading ? "Loading…" : "Refresh"}
    </Button>
  );
}
