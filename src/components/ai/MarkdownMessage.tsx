import { Children, isValidElement, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";
import { AiChartMessage } from "./AiChartMessage";
import { AiFileMessage } from "./AiFileMessage";
import { parseChartSpec } from "./aiChart";
import { parseFileSpec } from "./aiFile";

interface MarkdownMessageProps {
  content: string;
  className?: string;
}

const CHART_CODE_LANGUAGES = new Set(["chart", "chart-json", "json", ""]);
const FILE_CODE_LANGUAGES = new Set([
  "file",
  "file-json",
  "fichier",
  "document",
  "json",
  "",
]);

interface FencedCodeBlock {
  language: string;
  text: string;
}

function extractFencedCode(children: ReactNode): FencedCodeBlock | null {
  const codeElement = Children.toArray(children).find(isValidElement);
  if (!codeElement) return null;

  const props = codeElement.props as {
    className?: string;
    children?: ReactNode;
  };
  const languageMatch = /language-([\w-]+)/.exec(props.className ?? "");
  const language = (languageMatch?.[1] ?? "").toLowerCase();
  const text = Children.toArray(props.children)
    .map((part) => (typeof part === "string" ? part : ""))
    .join("");
  return { language, text };
}

/**
 * Extracts a chart spec from a fenced code block. The agent is instructed to
 * wrap chart JSON in a ```chart block, but ```json and unlabelled blocks are
 * accepted too so a slightly different fence still renders as a chart.
 */
function extractChartFromCode(block: FencedCodeBlock | null) {
  if (!block || !CHART_CODE_LANGUAGES.has(block.language)) return null;
  if (!block.text.trim()) return null;
  return parseChartSpec(block.text);
}

/**
 * Extracts a generated-document file card from a fenced code block. The agent
 * is instructed to wrap the `generate_document` payload in a ```file block,
 * while ```document, ```json and unlabelled blocks are accepted too.
 */
function extractFileFromCode(block: FencedCodeBlock | null) {
  if (!block || !FILE_CODE_LANGUAGES.has(block.language)) return null;
  if (!block.text.trim()) return null;
  return parseFileSpec(block.text);
}

/**
 * Renders assistant Markdown (GFM tables, lists, headings, code, quotes,
 * links, task lists...) with SmartStock chat typography.
 *
 * Fenced code blocks containing a valid chart spec are rendered as real
 * charts using the shadcn chart components.
 *
 * Raw HTML is intentionally not enabled: react-markdown escapes it by default.
 */
export function MarkdownMessage({ content, className }: MarkdownMessageProps) {
  return (
    <div className={cn("ai-markdown min-w-0 max-w-full", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre: ({ node: _node, children, ...props }) => {
            const block = extractFencedCode(children);
            const chart = extractChartFromCode(block);
            if (chart) {
              return <AiChartMessage spec={chart} />;
            }
            const file = extractFileFromCode(block);
            if (file) {
              return <AiFileMessage file={file} />;
            }
            return <pre {...props}>{children}</pre>;
          },
          table: ({ node: _node, children, ...props }) => (
            <div className="ai-markdown-table-wrap">
              <table {...props}>{children}</table>
            </div>
          ),
          a: ({ node: _node, children, ...props }) => (
            <a {...props} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
