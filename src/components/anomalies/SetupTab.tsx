import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { AlertRules } from "./AlertRules";
import { CallerGroups } from "./CallerGroups";
import { CauseClasses } from "./CauseClasses";
import { RollupStatus } from "./RollupStatus";
import { RouteRules } from "./RouteRules";

// Contents load when a section is first opened: the route rules' device list
// is slow.
function Section({
  title,
  hint,
  defaultOpen = false,
  children,
}: {
  title: string;
  hint: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="rounded-lg border border-border">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left"
      >
        <span className="flex-1">
          <span className="block text-sm font-medium">{title}</span>
          <span className="block text-sm text-muted-foreground">{hint}</span>
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && <div className="border-t border-border p-4">{children}</div>}
    </section>
  );
}

export function SetupTab() {
  return (
    <div className="space-y-3">
      <Section
        title="Alert rules"
        hint="Your own limits, such as failure rate or failed emergency calls"
        defaultOpen
      >
        <AlertRules />
      </Section>
      <Section
        title="Route rules"
        hint="Which gateways and trunks are checked, and what they are called"
      >
        <RouteRules />
      </Section>
      <Section
        title="Grouped callers"
        hint="Systems that count as one caller, such as a fax server"
      >
        <CallerGroups />
      </Section>
      <Section
        title="Cause classes"
        hint="Which cause codes count as a failure"
      >
        <CauseClasses />
      </Section>
      <Section title="Call history" hint="Last refresh and full rebuild">
        <RollupStatus />
      </Section>
    </div>
  );
}
