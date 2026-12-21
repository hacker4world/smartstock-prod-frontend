import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MarkdownMessage } from "@/components/ai/MarkdownMessage";
import { parseChartSpec } from "@/components/ai/aiChart";

describe("parseChartSpec", () => {
  it("normalizes a line chart payload", () => {
    const spec = parseChartSpec(
      JSON.stringify({
        type: "line",
        title: "Stock movement",
        xKey: "month",
        yLabel: "Units",
        series: [
          { key: "imports", label: "Imports" },
          { key: "exports", label: "Exports" },
        ],
        data: [
          { month: "2026-01", imports: 120, exports: 80 },
          { month: "2026-02", imports: 150, exports: 95 },
        ],
      }),
    );

    expect(spec?.type).toBe("line");
    if (spec?.type !== "line") return;
    expect(spec.series).toHaveLength(2);
    expect(spec.data).toHaveLength(2);
    expect(spec.data[1].imports).toBe(150);
  });

  it("normalizes a pie chart payload", () => {
    const spec = parseChartSpec(
      JSON.stringify({
        type: "pie",
        title: "Stock by warehouse",
        valueLabel: "Units",
        data: [
          { name: "Main", value: 1200 },
          { name: "Site", value: "450" },
        ],
      }),
    );

    expect(spec?.type).toBe("pie");
    if (spec?.type !== "pie") return;
    expect(spec.data).toEqual([
      { name: "Main", value: 1200 },
      { name: "Site", value: 450 },
    ]);
  });

  it("rejects unsupported or malformed payloads", () => {
    expect(parseChartSpec("not json")).toBeNull();
    expect(parseChartSpec(JSON.stringify({ type: "bar", data: [] }))).toBeNull();
    expect(
      parseChartSpec(JSON.stringify({ type: "pie", data: [{ name: "x", value: -1 }] })),
    ).toBeNull();
  });
});

describe("MarkdownMessage chart blocks", () => {
  it("renders a fenced chart block as a chart card", () => {
    const markdown = [
      "Here is the trend:",
      "",
      "```chart",
      JSON.stringify({
        type: "line",
        title: "Monthly imports",
        xKey: "month",
        series: [{ key: "value", label: "Imports" }],
        data: [
          { month: "2026-01", value: 10 },
          { month: "2026-02", value: 20 },
        ],
      }),
      "```",
    ].join("\n");

    render(<MarkdownMessage content={markdown} />);

    expect(screen.getByText("Monthly imports")).toBeInTheDocument();
    expect(screen.getByText("Line")).toBeInTheDocument();
  });

  it("keeps regular JSON code blocks as code", () => {
    const markdown = ["```json", '{"hello":"world"}', "```"].join("\n");

    const { container } = render(<MarkdownMessage content={markdown} />);

    expect(container.querySelector("pre")).not.toBeNull();
    expect(container.querySelector(".ai-chart-card")).toBeNull();
  });
});
