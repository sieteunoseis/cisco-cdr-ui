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

// Thresholds here mirror route_npa_anomalies() and
// route_carrier_anomalies() in cisco-cdr-processor.
export function RoutesHelp() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        <CircleHelp className="size-4" />
        Help
      </DialogTrigger>
      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-2xl">
        <DialogHeader className="pr-8">
          <DialogTitle>Routes & area codes guide</DialogTitle>
          <DialogDescription>
            Use this page to spot a carrier or route that has started failing
            calls to a particular area code.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 space-y-5 overflow-y-auto pr-2">
          <Section title="Where to start">
            <p className="text-muted-foreground">
              <strong>Needs attention</strong> lists everything flagged in the
              last 24 hours, inbound and outbound. Click <strong>Calls</strong>{" "}
              on a line to open the calls behind it.
            </p>
          </Section>

          <Section title="Checking an anomaly">
            <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
              <li>
                Compare <strong>Fail rate</strong> with{" "}
                <strong>Baseline</strong> to see how far from normal it is.
              </li>
              <li>
                Look at <strong>Other route</strong>. If another route to the
                same area code is working, suspect this route's carrier. If it
                is failing too, suspect the far end or a wider problem.
              </li>
              <li>
                Check <strong>Top causes</strong> for the cause codes behind the
                failures.
              </li>
              <li>
                Click <strong>Calls</strong> to see calls to that area code.
              </li>
            </ol>
          </Section>

          <Section title="Anomaly settings">
            <Terms
              items={[
                [
                  "Window",
                  "How far back to look for current failures. Defaults to 24 hours. Use a shorter one while a problem is happening, because a brief outage is diluted by a full day of good calls.",
                ],
                [
                  "Baseline days",
                  "How many previous days define normal. Each day is compared at the same time of day as the window.",
                ],
                [
                  "Sigma",
                  "How unusual the fail rate must be, in standard deviations (the pair's usual day-to-day variation). Lower flags more; higher flags only big jumps.",
                ],
                [
                  "Show all pairs",
                  "Lists every pair with calls in the window, not just flagged ones. Flagged pairs have a red fail rate.",
                ],
              ]}
            />
          </Section>

          <Section title="Choosing a sigma">
            <p className="text-muted-foreground">
              Example: a pair that normally fails 5% of calls, with a standard
              deviation of 4 points.
            </p>
            <table className="w-full text-left">
              <thead className="border-b border-border">
                <tr>
                  <th className="py-1 pr-3 font-medium">Sigma</th>
                  <th className="py-1 pr-3 font-medium">Sigma limit</th>
                  <th className="py-1 font-medium">Flagged from</th>
                </tr>
              </thead>
              <tbody className="text-muted-foreground">
                <tr>
                  <td className="py-1 pr-3">1</td>
                  <td className="py-1 pr-3">9%</td>
                  <td className="py-1">15% (10-point minimum applies)</td>
                </tr>
                <tr>
                  <td className="py-1 pr-3">2</td>
                  <td className="py-1 pr-3">13%</td>
                  <td className="py-1">15% (10-point minimum applies)</td>
                </tr>
                <tr>
                  <td className="py-1 pr-3">3 (default)</td>
                  <td className="py-1 pr-3">17%</td>
                  <td className="py-1">Above 17%</td>
                </tr>
                <tr>
                  <td className="py-1 pr-3">4</td>
                  <td className="py-1 pr-3">21%</td>
                  <td className="py-1">Above 21%</td>
                </tr>
              </tbody>
            </table>
            <p className="text-muted-foreground">
              Start with 3. Try 2 if problems are being missed, or 4 if erratic
              routes cause false flags. On very steady routes the 10-point
              minimum decides, so changing sigma may do nothing.
            </p>
          </Section>

          <Section title="When a pair is flagged">
            <p className="text-muted-foreground">All of these must be true:</p>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              <li>At least 10 attempts in the window</li>
              <li>At least 5 network failures</li>
              <li>
                Failures to at least 3 different numbers from at least 3
                different callers, so one person redialing a bad number is
                ignored. Systems with several lines, such as a fax server, can be grouped to count as one caller
              </li>
              <li>Fail rate at least 10 points above baseline</li>
              <li>Fail rate above baseline by more than the sigma setting</li>
            </ul>
            <p className="text-muted-foreground">
              <strong>Score (σ)</strong> is how many standard deviations above
              baseline the pair is now. The deviation is never taken as less
              than 2 points, and is set to 5 points when there are fewer than 3
              days of baseline data (the <strong>n</strong> beside Baseline).
            </p>
          </Section>

          <Section title="Carriers tab: warnings and alerts">
            <p className="text-muted-foreground">
              Splits each area code and route by the called number's carrier and
              compares it with the previous 7 days. Every condition for a level
              must be met. Warnings are only shown on this page.
            </p>
            <table className="w-full text-left">
              <thead className="border-b border-border">
                <tr>
                  <th className="py-1 pr-3 font-medium">Condition</th>
                  <th className="py-1 pr-3 font-medium">Warning</th>
                  <th className="py-1 font-medium">Alert</th>
                </tr>
              </thead>
              <tbody className="text-muted-foreground">
                {[
                  ["Attempts", "8+", "10+"],
                  ["Network failures", "3+", "5+"],
                  ["Different numbers and callers", "2+ each", "3+ each"],
                  ["Points above baseline", "8+", "10+"],
                ].map(([condition, warning, alert]) => (
                  <tr key={condition}>
                    <td className="py-1 pr-3">{condition}</td>
                    <td className="py-1 pr-3">{warning}</td>
                    <td className="py-1">{alert}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-muted-foreground">
              A high <strong>Caller hangup</strong> count with few network
              failures can mean callers are hearing silence or a recording.
              Calls to prefixes with no known carrier are left out.
            </p>
          </Section>

          <Section title="Inbound tab: what gets flagged">
            <Terms
              items={[
                [
                  "Never connects",
                  "Alert. No call got through: 3 or more calls when other trunks connect at least 80% of the same kind of caller, or 10 or more with nothing to compare.",
                ],
                [
                  "Low connect rate",
                  "Warning. At least 20 calls, and 15 points or more below the other trunks.",
                ],
                [
                  "Rejected number",
                  "Warning. One number rejected as not in service 5 or more times, from 3 or more callers.",
                ],
                [
                  "Rejected range",
                  "Warning. 3 or more different numbers rejected on a trunk, making up at least 1% of its calls. Often a block of numbers that was never set up.",
                ],
              ]}
            />
            <p className="text-muted-foreground">
              Callers with blocked caller ID are checked separately. These
              checks compare trunks with each other, not with the past, so they
              find problems that have been there since a trunk went live.
            </p>
          </Section>

          <Section title="Types of unanswered call">
            <Terms
              items={[
                [
                  "Network fail",
                  "Routing, number translation or carrier failure. The only type that counts toward anomalies.",
                ],
                [
                  "Capacity fail",
                  "No free channel or congestion, usually full trunks. Shown but not scored.",
                ],
                [
                  "Busy/no answer/ not in service",
                  "The far end was busy, did not pick up, or the number is not in service (cause 1). Not scored, so a carrier wrongly reporting good numbers as not in service will not be flagged.",
                ],
                ["Caller hangup", "The caller hung up before an answer."],
              ]}
            />
            <p className="text-muted-foreground">
              The Cause classes tab controls which cause codes fall into each
              type. Unlisted codes count as network failures.
            </p>
          </Section>

          <Section title="Which calls are counted">
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              <li>
                Gateways are counted automatically. SIP trunks are counted only
                when a route rule names them.
              </li>
              <li>
                Use an Exclude rule for tie lines and other paths that do not
                reach the public phone network.
              </li>
              <li>
                When several rules match a device, the lowest priority number
                wins.
              </li>
              <li>
                Changing a rule or cause class rebuilds the history
                automatically, starting within about 5 minutes.
              </li>
            </ul>
          </Section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
