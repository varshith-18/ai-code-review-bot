import * as React from "react";
import * as RechartsPrimitive from "recharts";
import { cn } from "@/lib/utils";

export type ChartConfig = {
  [k: string]: {
    label?: React.ReactNode;
    icon?: React.ComponentType;
    color?: string;
  };
};

type ChartContextProps = { config: ChartConfig };
const ChartContext = React.createContext<ChartContextProps | null>(null);

export function useChart() {
  const ctx = React.useContext(ChartContext);
  if (!ctx) throw new Error("useChart must be used within <ChartContainer>");
  return ctx;
}

export const ChartContainer = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<"div"> & {
    config: ChartConfig;
    children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>["children"];
  }
>(({ className, children, config, ...props }, ref) => {
  return (
    <div ref={ref} className={cn("h-[300px] w-full", className)} {...props}>
      <ChartContext.Provider value={{ config }}>
        <RechartsPrimitive.ResponsiveContainer>{children}</RechartsPrimitive.ResponsiveContainer>
      </ChartContext.Provider>
    </div>
  );
});
ChartContainer.displayName = "Chart";

export const ChartTooltip = RechartsPrimitive.Tooltip;

export const ChartTooltipContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<typeof RechartsPrimitive.Tooltip> & React.ComponentProps<"div"> & {
    nameKey?: string;
    labelKey?: string;
  }
>(({ className, payload, label, nameKey, labelKey, active }, ref) => {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  const name = (nameKey && (p.payload as any)?.[nameKey]) ?? p.name;
  const lbl = (labelKey && (p.payload as any)?.[labelKey]) ?? label;
  return (
    <div ref={ref} className={cn("rounded-md border bg-popover p-2 text-xs shadow-md", className)}>
      <div className="mb-1 font-medium">{lbl}</div>
      {payload.map((item, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
          <span>
            {name}: {item.value as any}
          </span>
        </div>
      ))}
    </div>
  );
});
ChartTooltipContent.displayName = "ChartTooltipContent";
