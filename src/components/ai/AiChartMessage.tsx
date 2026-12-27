import { useMemo } from "react";
import { PieChart as PieChartIcon, TrendingUp } from "lucide-react";
import {
  CartesianGrid,
  Cell,
  Line,
  LineChart as RechartsLineChart,
  Pie,
  PieChart as RechartsPieChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import type { AiChartSpec } from "./aiChart";

const CHART_PALETTE = [
  "#10b981",
  "#0ea5e9",
  "#f59e0b",
  "#8b5cf6",
  "#ef4444",
  "#14b8a6",
  "#ec4899",
  "#84cc16",
];

function formatCompactNumber(value: number): string {
  if (Math.abs(value) < 1000) return String(value);
  try {
    return new Intl.NumberFormat(undefined, {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);
  } catch {
    return value.toLocaleString();
  }
}

interface AiChartMessageProps {
  spec: AiChartSpec;
  className?: string;
}

/**
 * Renders a chart payload from the AI agent using the shadcn chart primitives
 * (ChartContainer / ChartTooltip / ChartLegend) on top of Recharts.
 */
export function AiChartMessage({ spec, className }: AiChartMessageProps) {
  const isLine = spec.type === "line";

  const { config, lineRows, pieRows, total } = useMemo(() => {
    if (spec.type === "line") {
      const chartConfig: ChartConfig = {};
      const safeKeys = spec.series.map((series, index) => {
        const safeKey = `series${index}`;
        chartConfig[safeKey] = {
          label: series.label,
          color: series.color ?? CHART_PALETTE[index % CHART_PALETTE.length],
        };
        return { sourceKey: series.key, safeKey };
      });

      const rows = spec.data.map((row) => {
        const normalized: Record<string, string | number | null> = {
          __x: String(row[spec.xKey] ?? ""),
        };
        for (const { sourceKey, safeKey } of safeKeys) {
          const value = row[sourceKey];
          normalized[safeKey] = typeof value === "number" ? value : null;
        }
        return normalized;
      });

      return { config: chartConfig, lineRows: rows, pieRows: [], total: 0 };
    }

    const chartConfig: ChartConfig = {};
    const rows = spec.data.map((item, index) => {
      const safeKey = `slice${index}`;
      chartConfig[safeKey] = {
        label: item.name,
        color: CHART_PALETTE[index % CHART_PALETTE.length],
      };
      return {
        __key: safeKey,
        __name: item.name,
        __value: item.value,
        fill: `var(--color-${safeKey})`,
      };
    });

    return {
      config: chartConfig,
      lineRows: [],
      pieRows: rows,
      total: spec.data.reduce((sum, item) => sum + item.value, 0),
    };
  }, [spec]);

  const title = spec.title;
  const subtitle = spec.subtitle;
  const footerLabel =
    spec.type === "line" ? spec.yLabel : spec.valueLabel;

  return (
    <figure
      className={cn(
        "ai-chart-card my-2 w-full max-w-full overflow-hidden rounded-xl border border-border/80 bg-card/85 shadow-sm",
        className,
      )}
    >
      {(title || subtitle) && (
        <figcaption className="flex items-start justify-between gap-3 border-b border-border/60 bg-gradient-to-r from-cyan-500/[0.07] via-indigo-500/[0.05] to-fuchsia-500/[0.07] px-3.5 py-2.5">
          <div className="min-w-0">
            {title && (
              <p className="truncate text-xs font-semibold text-foreground">
                {title}
              </p>
            )}
            {subtitle && (
              <p className="mt-0.5 text-[10px] leading-relaxed text-muted-foreground">
                {subtitle}
              </p>
            )}
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-700 dark:text-cyan-300">
            {isLine ? (
              <TrendingUp className="h-3 w-3" />
            ) : (
              <PieChartIcon className="h-3 w-3" />
            )}
            {isLine ? "Line" : "Pie"}
          </span>
        </figcaption>
      )}

      <div className="px-2 pb-2 pt-3">
        {spec.type === "line" ? (
          <ChartContainer
            config={config}
            className="aspect-auto h-[230px] w-full"
          >
            <RechartsLineChart
              data={lineRows}
              margin={{ top: 6, right: 12, left: -10, bottom: 0 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="__x"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={16}
                tickFormatter={(value) =>
                  typeof value === "string" && value.length > 14
                    ? `${value.slice(0, 13)}…`
                    : String(value)
                }
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={6}
                width={46}
                tickFormatter={(value) =>
                  typeof value === "number" ? formatCompactNumber(value) : String(value)
                }
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent indicator="line" />}
              />
              {spec.series.length > 1 && (
                <ChartLegend content={<ChartLegendContent />} />
              )}
              {spec.series.map((series, index) => (
                <Line
                  key={series.key}
                  type="monotone"
                  dataKey={`series${index}`}
                  stroke={`var(--color-series${index})`}
                  strokeWidth={2.25}
                  dot={false}
                  activeDot={{
                    r: 4,
                    strokeWidth: 2,
                    stroke: "hsl(var(--card))",
                  }}
                  connectNulls
                />
              ))}
            </RechartsLineChart>
          </ChartContainer>
        ) : (
          <ChartContainer
            config={config}
            className="mx-auto aspect-auto h-[240px] w-full max-w-[320px]"
          >
            <RechartsPieChart>
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent hideLabel nameKey="__key" />
                }
              />
              <Pie
                data={pieRows}
                dataKey="__value"
                nameKey="__key"
                innerRadius={52}
                outerRadius={84}
                paddingAngle={2}
                cornerRadius={3}
                strokeWidth={2}
                stroke="hsl(var(--card))"
              >
                {pieRows.map((entry) => (
                  <Cell
                    key={entry.__key}
                    fill={`var(--color-${entry.__key})`}
                  />
                ))}
              </Pie>
              <ChartLegend
                content={
                  <ChartLegendContent
                    nameKey="__key"
                    className="flex-wrap gap-x-4 gap-y-1"
                  />
                }
              />
            </RechartsPieChart>
          </ChartContainer>
        )}
      </div>

      {(footerLabel || spec.type === "pie") && (
        <div className="flex items-center justify-between gap-2 border-t border-border/50 px-3.5 py-1.5 text-[10px] text-muted-foreground">
          <span>{footerLabel ? `Unit: ${footerLabel}` : ""}</span>
          {spec.type === "pie" && (
            <span className="tabular-nums">
              Total: {formatCompactNumber(total)}
            </span>
          )}
        </div>
      )}
    </figure>
  );
}
