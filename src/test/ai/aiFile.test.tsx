import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MarkdownMessage } from "@/components/ai/MarkdownMessage";
import {
  formatAiFileType,
  normalizeFileSpec,
  parseFileSpec,
  resolveAiFileUrl,
} from "@/components/ai/aiFile";

const FILE_PAYLOAD = {
  fileName: "rapport-stock.html",
  type: "text/html",
  url: "/uploads/ai-documents/generated/rapport-stock.html",
};

describe("parseFileSpec", () => {
  it("normalizes a generated-document file-card payload", () => {
    expect(parseFileSpec(JSON.stringify(FILE_PAYLOAD))).toEqual(FILE_PAYLOAD);
  });

  it("accepts common field aliases and infers the type", () => {
    const spec = normalizeFileSpec({
      filename: "audit.pdf",
      downloadUrl: "https://api.example.com/uploads/audit.pdf",
    });

    expect(spec).toEqual({
      fileName: "audit.pdf",
      type: "application/pdf",
      url: "https://api.example.com/uploads/audit.pdf",
    });
  });

  it('unwraps a tool-result envelope if copied into the file block', () => {
    expect(
      normalizeFileSpec({
        ok: true,
        asOf: "2026-12-25T00:00:00.000Z",
        data: FILE_PAYLOAD,
      }),
    ).toEqual(FILE_PAYLOAD);
  });

  it("rejects malformed or unsafe payloads", () => {
    expect(parseFileSpec("not json")).toBeNull();
    expect(parseFileSpec(JSON.stringify({ fileName: "x.html" }))).toBeNull();
    expect(
      parseFileSpec(
        JSON.stringify({ ...FILE_PAYLOAD, url: "javascript:alert(1)" }),
      ),
    ).toBeNull();
    expect(
      parseFileSpec(JSON.stringify({ ...FILE_PAYLOAD, url: "//evil.example/x" })),
    ).toBeNull();
    expect(parseFileSpec(JSON.stringify({ fileName: "", url: "/uploads/x" }))).toBeNull();
  });

  it("resolves relative download URLs against the API base URL", () => {
    expect(
      resolveAiFileUrl(
        "/uploads/ai-documents/generated/rapport-stock.html",
        "http://localhost:3000/",
      ),
    ).toBe(
      "http://localhost:3000/uploads/ai-documents/generated/rapport-stock.html",
    );
    expect(resolveAiFileUrl("https://cdn.example.com/a.html", "http://x")).toBe(
      "https://cdn.example.com/a.html",
    );
    expect(formatAiFileType("text/html", "rapport-stock.html")).toBe("HTML");
  });
});

describe("MarkdownMessage file blocks", () => {
  it("renders a fenced file block as a file card with a download button", () => {
    const markdown = [
      "Voici votre rapport :",
      "",
      "```file",
      JSON.stringify(FILE_PAYLOAD),
      "```",
    ].join("\n");

    const { container } = render(<MarkdownMessage content={markdown} />);

    expect(screen.getByText("rapport-stock.html")).toBeInTheDocument();
    expect(screen.getByText("HTML")).toBeInTheDocument();
    expect(screen.getByText("text/html")).toBeInTheDocument();

    const link = screen.getByRole("link", {
      name: "Télécharger rapport-stock.html",
    });
    expect(link).toHaveAttribute("download", "rapport-stock.html");
    expect(link.getAttribute("href")).toContain(
      "/uploads/ai-documents/generated/rapport-stock.html",
    );
    expect(container.querySelector(".ai-file-card")).not.toBeNull();
  });

  it("renders a file card from a json fenced block too", () => {
    const markdown = ["```json", JSON.stringify(FILE_PAYLOAD), "```"].join("\n");
    const { container } = render(<MarkdownMessage content={markdown} />);

    expect(container.querySelector(".ai-file-card")).not.toBeNull();
  });

  it("keeps unrelated JSON code blocks as code", () => {
    const markdown = ["```json", '{"hello":"world"}', "```"].join("\n");
    const { container } = render(<MarkdownMessage content={markdown} />);

    expect(container.querySelector("pre")).not.toBeNull();
    expect(container.querySelector(".ai-file-card")).toBeNull();
  });
});
