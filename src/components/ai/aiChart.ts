/**
 * Parser and normalizer for chart payloads emitted by the SmartStock AI agent.
 *
 * The agent sends chart definitions as JSON inside a fenced code block:
 *
 * ```chart
 * { "type": "line", "title": "...", "xKey": "month",
 *   "series": [{ "key": "stock", "label": "Stock" }],
 *   "data": [{ "month": "2026-01", "stock": 120 }] }
 * ```
 *
 * Only line and pie charts are supported for now.
 */

export type AiChartType = "line" | "pie";

export interface AiLineChartSpec {
  type: "line";
  title?: string;
  subtitle?: string;
  xKey: string;
  xLabel?: string;
  yLabel?: string;
  series: Array<{ key: string; label: string; color?: string }>;
  data: Array<Record<string, string | number | null>>;
}

export interface AiPieChartSpec {
  type: "pie";
  title?: string;
  subtitle?: string;
  valueLabel?: string;
  data: Array<{ name: string; value: number }>;
}

export type AiChartSpec = AiLineChartSpec | AiPieChartSpec;

const MAX_LINE_ROWS = 500;
const MAX_LINE_SERIES = 6;
const MAX_PIE_ROWS = 24;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function coerceNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const parsed = Number(trimmed.replace(/,/g, ""));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/**
 * Chart colors are injected into a <style> tag by ChartStyle, so only allow
 * safe, self-contained CSS color values from model output.
 */
function sanitizeColor(value: unknown): string | undefined {
  const color = getString(value);
  if (!color) return undefined;
  const isSafe =
    /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color) ||
    /^(?:rgb|rgba|hsl|hsla)\(\s*[0-9.%\s,/+-]+\s*\)$/i.test(color) ||
    /^[a-z]{3,20}$/i.test(color);
  return isSafe ? color : undefined;
}

function detectChartType(raw: Record<string, unknown>): AiChartType | null {
  const candidate =
    getString(raw.type) ??
    getString(raw.chartType) ??
    getString(raw.chart);
  if (!candidate) return null;
  const normalized = candidate.toLowerCase();
  if (normalized === "line" || normalized === "line-chart" || normalized === "linechart") {
    return "line";
  }
  if (
    normalized === "pie" ||
    normalized === "pie-chart" ||
    normalized === "piechart" ||
    normalized === "donut" ||
    normalized === "doughnut"
  ) {
    return "pie";
  }
  return null;
}

function normalizeLine(raw: Record<string, unknown>): AiLineChartSpec | null {
  if (!Array.isArray(raw.data)) return null;

  const rows = raw.data
    .slice(0, MAX_LINE_ROWS)
    .filter(isRecord);
  if (rows.length === 0) return null;

  const firstRow = rows[0];
  const availableKeys = Object.keys(firstRow);

  // Parse explicit series first, then fall back to numeric columns.
  let series: Array<{ key: string; label: string; color?: string }> = [];
  if (Array.isArray(raw.series)) {
    const seen = new Set<string>();
    for (const item of raw.series) {
      if (series.length >= MAX_LINE_SERIES) break;
      let key: string | undefined;
      let label: string | undefined;
      let color: string | undefined;

      if (typeof item === "string") {
        key = getString(item);
      } else if (isRecord(item)) {
        key = getString(item.key) ?? getString(item.dataKey) ?? getString(item.name);
        label = getString(item.label) ?? getString(item.name);
        color = sanitizeColor(item.color);
      }

      if (!key || seen.has(key)) continue;
      seen.add(key);
      series.push({ key, label: label ?? key, ...(color ? { color } : {}) });
    }
  }

  const explicitXKey =
    getString(raw.xKey) ?? getString(raw.x) ?? getString(raw.categoryKey);

  let xKey = explicitXKey;
  if (!xKey) {
    const seriesKeys = new Set(series.map((s) => s.key));
    const preferred = ["name", "label", "x", "date", "month", "period", "week", "year", "category"];
    xKey =
      preferred.find((key) => key in firstRow && !seriesKeys.has(key)) ??
      availableKeys.find((key) => !seriesKeys.has(key)) ??
      availableKeys[0];
  }
  if (!xKey) return null;

  if (series.length === 0) {
    series = availableKeys
      .filter((key) => key !== xKey)
      .filter((key) => rows.some((row) => coerceNumber(row[key]) !== null))
      .slice(0, MAX_LINE_SERIES)
      .map((key) => ({ key, label: key }));
  }

  // Drop series that have no numeric points at all.
  series = series.filter((item) =>
    rows.some((row) => coerceNumber(row[item.key]) !== null),
  );
  if (series.length === 0) return null;

  const data = rows.map((row, index) => {
    const normalized: Record<string, string | number | null> = {};
    const xValue = row[xKey];
    normalized[xKey] =
      typeof xValue === "string" || typeof xValue === "number"
        ? xValue
        : String(index + 1);
    for (const item of series) {
      normalized[item.key] = coerceNumber(row[item.key]);
    }
    return normalized;
  });

  return {
    type: "line",
    title: getString(raw.title),
    subtitle: getString(raw.subtitle),
    xKey,
    xLabel: getString(raw.xLabel),
    yLabel: getString(raw.yLabel),
    series,
    data,
  };
}

function normalizePie(raw: Record<string, unknown>): AiPieChartSpec | null {
  if (!Array.isArray(raw.data)) return null;

  const rows = raw.data
    .slice(0, MAX_PIE_ROWS)
    .filter(isRecord);
  if (rows.length === 0) return null;

  const firstRow = rows[0];
  const availableKeys = Object.keys(firstRow);

  let nameKey =
    getString(raw.nameKey) ?? getString(raw.categoryKey) ?? getString(raw.labelKey);
  if (!nameKey) {
    nameKey =
      availableKeys.find((key) =>
        rows.some(
          (row) =>
            typeof row[key] === "string" && coerceNumber(row[key]) === null,
        ),
      ) ?? "name";
  }

  let valueKey = getString(raw.valueKey) ?? getString(raw.dataKey);
  if (!valueKey) {
    const preferred = ["value", "count", "total", "stock", "amount", "quantity"];
    valueKey =
      preferred.find((key) => key !== nameKey && rows.some((row) => coerceNumber(row[key]) !== null)) ??
      availableKeys.find((key) => key !== nameKey && rows.some((row) => coerceNumber(row[key]) !== null));
  }
  if (!valueKey) return null;

  const data: Array<{ name: string; value: number }> = [];
  rows.forEach((row, index) => {
    const value = coerceNumber(row[valueKey]);
    if (value === null || value < 0) return;
    const rawName = row[nameKey];
    const name =
      typeof rawName === "string" || typeof rawName === "number"
        ? String(rawName)
        : `Item ${index + 1}`;
    data.push({ name, value });
  });

  if (data.length === 0) return null;
  if (data.every((item) => item.value === 0)) return null;

  return {
    type: "pie",
    title: getString(raw.title),
    subtitle: getString(raw.subtitle),
    valueLabel: getString(raw.valueLabel) ?? getString(raw.yLabel) ?? getString(raw.unit),
    data,
  };
}

export function normalizeChartSpec(raw: unknown): AiChartSpec | null {
  if (!isRecord(raw)) return null;
  const type = detectChartType(raw);
  if (type === "line") return normalizeLine(raw);
  if (type === "pie") return normalizePie(raw);
  return null;
}

export function parseChartSpec(input: string): AiChartSpec | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  try {
    return normalizeChartSpec(JSON.parse(trimmed));
  } catch {
    return null;
  }
}
