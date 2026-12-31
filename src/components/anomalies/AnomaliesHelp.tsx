import { CircleHelp } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h3 className="font-medium">{title}</h3>
      {children}
    </section>
  );
}

function Terms({ items }: { items: [string, string][] }) {
  return (
    <dl className="grid gap-x-4 gap-y-1.5 sm:grid-cols-[9rem_1fr]">
      {items.map(([term, text]) => (
        <div key={term} className="contents">
          <dt className="font-medium">{term}</dt>
          <dd className="text-muted-foreground max-sm:mb-1">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

function Grid({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <table className="w-full text-left">
      <thead className="border-b border-border">
        <tr>
          {head.map((h) => (
            <th key={h} className="py-1 pr-3 font-medium">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="text-muted-foreground">
        {rows.map((row) => (
          <tr key={row[0]}>
            {row.map((cell, i) => (
              <td key={head[i]} className="py-1 pr-3">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// Thresholds here mirror cisco-cdr-processor: route_npa_anomalies(),
// route_carrier_anomalies(), src/outbound-checks.js and src/inbound-checks.js.
export function AnomaliesHelp() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        <CircleHelp className="size-4" />
        Help
      </DialogTrigger>
      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-2xl">
        <DialogHeader className="pr-8">
          <DialogTitle>Anomalies guide</DialogTitle>
          <DialogDescription>
            Start with Needs attention. The tabs are there for when you want the
            detail.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 space-y-5 overflow-y-auto pr-2">
          <Section title="Needs attention">
            <Terms
              items={[
                [
                  "What is in it",
                  "Your alert rules that are over their limit, plus checks that run by themselves. The list is checked when you open the page, change the window or click Refresh.",
                ],
                [
                  "Window",
                  "At the top of the page: how far back the list and the tabs look. This browser remembers your choice. Alert rules keep their own windows. Stopped trunks and callers who never connect stay listed until a call gets through.",
                ],
                ["Alert", "Clear enough to act on now."],
                ["Warning", "Worth a look, but may turn out to be nothing."],
                [
                  "Links",
                  "Calls opens the calls behind a line, Last calls opens the 2 hours before a trunk stopped, Show lists the numbers behind an alert rule, and Details opens the tab with the full list.",
                ],
              ]}
            />
          </Section>

          <Section title="Alert rules">
            <p className="text-muted-foreground">
              Your own limits, under Setup. Each one looks at its own window,
              such as 15m, 1h or 1d. A rule only shows on this page; it does not
              send a message.
            </p>
            <Terms
              items={[
                [
                  "Volume Spike",
                  "Calls compared with the window just before. 2 means twice as many. Set Direction to below to catch a drop: 0.5 means half or less.",
                ],
                [
                  "Failure Rate",
                  "Percent of calls that failed. Busy, no answer and normal hang-ups are not failures.",
                ],
                [
                  "Label Volume",
                  "Number of calls matching a label. Below catches something that has gone quiet.",
                ],
                ["Long Call", "Calls longer than the threshold, in seconds."],
                [
                  "Quality Degradation",
                  "Calls with poor MOS, jitter, latency or packet loss.",
                ],
                [
                  "Failed Calls",
                  "Failed calls matching a label, for calls that must always work, such as emergency calls. Always listed first.",
                ],
              ]}
            />
            <Terms
              items={[
                [
                  "Label",
                  "Limits a rule to calls matching one of the labels from the Settings page.",
                ],
                [
                  "Minimum calls",
                  "For Long Call and Quality Degradation: how many calls must be over the limit. With 1, a single bad call is enough, which is usually too sensitive.",
                ],
                [
                  "Too many alerts?",
                  "Open Setup, compare the current value beside the rule with its limit, and raise the limit to just above a normal busy hour.",
                ],
              ]}
            />
            <p className="text-muted-foreground">
              Failure Rate, Label Volume and Failed Calls skip calls where
              nothing was dialed, so one faulty line cannot set them off. Those
              lines are listed on the Dead numbers tab.
            </p>
          </Section>

          <Section title="Automatic checks">
            <Terms
              items={[
                [
                  "Trunk stopped",
                  "Alert. A gateway port or trunk with no calls in the last 2 hours that had 100 or more at this time both yesterday and a week ago. Skipped on much quieter days, such as holidays. It stays listed until the trunk carries a call. Dismiss takes it off for everyone, for a trunk you have retired.",
                ],
                [
                  "No trunk reached",
                  "Alert. 20 or more outside calls failed before reaching a trunk, and at least 3 times the usual number. Often every circuit is busy or down.",
                ],
                [
                  "Whole route",
                  "A route's fail rate is above its previous 14 days: 5 points is a warning, 10 is an alert.",
                ],
                [
                  "Area code",
                  "Alert. One area code is failing on one route. See Area code check below.",
                ],
                [
                  "Carrier",
                  "Calls to one carrier's numbers in an area code are failing. Warning at 8 points above the previous 7 days, alert at 10.",
                ],
                [
                  "Never connects",
                  "Alert. No inbound call got through on a trunk: 3 or more calls when other trunks connect at least 80% of the same kind of caller, or 10 or more with nothing to compare. The list always looks back 7 days for this, so it stays until a call gets through.",
                ],
                [
                  "Low connect rate",
                  "Warning. At least 20 inbound calls, connecting 15 points or more below the other trunks.",
                ],
                [
                  "Rejected number",
                  "Warning. One of your numbers was rejected as not in service 5 or more times from 3 or more callers, or 3 or more numbers were rejected on one trunk (1% of its calls). They may not be set up.",
                ],
                [
                  "Dead number",
                  "Warning. An outside number that is not in service was dialed 10 or more times.",
                ],
                [
                  "Nothing dialed",
                  "Warning. A line placed 100 or more calls a day without dialing. Often a phone off the hook or a wiring fault.",
                ],
                [
                  "Unlisted trunk",
                  "Warning. A SIP trunk calls 10 or more area codes, but no route rule names it, so it is not being checked.",
                ],
              ]}
            />
            <p className="text-muted-foreground">
              Failures must involve several different numbers and callers, so
              one person redialing a bad number is ignored.
            </p>
          </Section>

          <Section title="Looking into an outbound problem">
            <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
              <li>
                On the Outbound tab, compare <strong>Fail rate</strong> with{" "}
                <strong>Usual</strong>.
              </li>
              <li>
                Look at <strong>Other route</strong>. If another route to the
                same area code works, suspect this route's carrier. If it fails
                too, suspect the far end.
              </li>
              <li>
                Change <strong>Group by</strong> to Carrier or Whole route to
                see how wide the problem is.
              </li>
              <li>
                Set <strong>Window</strong> short while a problem is happening,
                and to 3 or 7 days for a slow one or a route with few calls.
              </li>
            </ol>
          </Section>

          <Section title="Area code check and sigma">
            <p className="text-muted-foreground">
              Compares each area code and route with the same time of day on
              earlier days. Flagged when there are at least 10 calls and 5
              failures, to 3 different numbers from 3 different callers, and the
              fail rate is both 10 points and more than the sigma limit above
              usual.
            </p>
            <p className="text-muted-foreground">
              Sigma, under More options, is how far outside the normal
              day-to-day variation it must be. Lower flags more. Example: a
              route that usually fails 5%, give or take 4 points:
            </p>
            <Grid
              head={["Sigma", "Sigma limit", "Flagged"]}
              rows={[
                ["1", "9%", "From 15% (the 10-point minimum)"],
                ["2", "13%", "From 15% (the 10-point minimum)"],
                ["3 (default)", "17%", "Above 17%"],
                ["4", "21%", "Above 21%"],
              ]}
            />
          </Section>

          <Section title="What counts as failed">
            <Terms
              items={[
                [
                  "Failed",
                  "Routing, number translation or carrier failure. The only type the outbound checks score, except that No trunk reached also counts full trunks.",
                ],
                [
                  "Trunks full",
                  "No free channel or congestion. Shown, not scored.",
                ],
                [
                  "Not counted",
                  "Busy, no answer, number not in service, or the caller hung up. Many hang-ups with few failures can mean callers hear silence.",
                ],
              ]}
            />
            <p className="text-muted-foreground">
              Cause classes, under Setup, decide which cause code is which.
              Unlisted codes count as failed.
            </p>
          </Section>

          <Section title="Setup">
            <Terms
              items={[
                [
                  "Route rules",
                  "Gateways are checked automatically. A SIP trunk is only checked once a rule names it. Use Exclude for tie lines. The lowest priority number wins.",
                ],
                [
                  "Grouped callers",
                  "Makes a system with several lines, such as a fax server, count as one caller.",
                ],
                [
                  "Call history",
                  "Refreshes every 5 minutes. Changing a route rule or cause class rebuilds all of it, which can take a couple of hours.",
                ],
              ]}
            />
          </Section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
