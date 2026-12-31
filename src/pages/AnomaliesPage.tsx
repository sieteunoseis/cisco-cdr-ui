import { useSearchParams } from "react-router-dom";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { AnomaliesHelp } from "@/components/anomalies/AnomaliesHelp";
import { AreaCodesTab } from "@/components/anomalies/AreaCodesTab";
import { AttentionCard } from "@/components/anomalies/AttentionCard";
import { InboundTab } from "@/components/anomalies/InboundTab";
import { OutboundTab } from "@/components/anomalies/OutboundTab";
import { RepeatsTab } from "@/components/anomalies/RepeatsTab";
import { SetupTab } from "@/components/anomalies/SetupTab";
import { WindowField } from "@/components/anomalies/shared";
import { useAnomalyWindow } from "@/hooks/useAnomalyWindow";

const TABS = [
  { value: "outbound", label: "Outbound", Content: OutboundTab },
  { value: "inbound", label: "Inbound", Content: InboundTab },
  { value: "repeats", label: "Dead numbers", Content: RepeatsTab },
  { value: "area-codes", label: "Area codes", Content: AreaCodesTab },
  { value: "setup", label: "Setup", Content: SetupTab },
];

export function AnomaliesPage() {
  const [params, setParams] = useSearchParams();
  const [window, setWindow] = useAnomalyWindow();
  const wanted = params.get("tab");
  const tab = TABS.some((t) => t.value === wanted) ? wanted : "outbound";

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Anomalies</h1>
          <p className="text-sm text-muted-foreground">
            What looks wrong with calls right now, and the detail behind it.
          </p>
        </div>
        <div className="flex shrink-0 items-end gap-2">
          <WindowField value={window} onChange={setWindow} />
          <AnomaliesHelp />
        </div>
      </div>
      <AttentionCard window={window} />
      <Tabs
        value={tab}
        onValueChange={(value) =>
          setParams({ tab: String(value) }, { replace: true })
        }
      >
        <div className="overflow-x-auto">
          <TabsList>
            {TABS.map((t) => (
              <TabsTrigger key={t.value} value={t.value}>
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        {TABS.map(({ value, Content }) => (
          <TabsContent key={value} value={value}>
            <Content window={window} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
