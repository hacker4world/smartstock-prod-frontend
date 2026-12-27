import type { MouseEvent } from "react";
import { Download, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { base_url } from "@/services/axios.client";
import {
  formatAiFileType,
  resolveAiFileUrl,
  type AiFileSpec,
} from "./aiFile";

interface AiFileMessageProps {
  file: AiFileSpec;
  className?: string;
}

function triggerDownload(href: string, fileName: string, openInNewTab = false): void {
  const link = document.createElement("a");
  link.href = href;
  link.download = fileName;
  link.rel = "noopener noreferrer";
  if (openInNewTab) link.target = "_blank";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/**
 * Renders a generated document payload from the AI agent as a file card with
 * a download button. Uses a blob download when possible so files still
 * download when the API is served from another origin.
 */
export function AiFileMessage({ file, className }: AiFileMessageProps) {
  const href = resolveAiFileUrl(file.url, base_url);
  const typeLabel = formatAiFileType(file.type, file.fileName);

  const handleDownload = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      typeof fetch !== "function" ||
      typeof URL.createObjectURL !== "function"
    ) {
      return;
    }

    // Intercept synchronously so the browser does not navigate away before
    // the blob download finishes; fall back to a regular download link.
    event.preventDefault();
    void (async () => {
      try {
        const response = await fetch(href, { credentials: "omit" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        triggerDownload(objectUrl, file.fileName);
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
      } catch {
        triggerDownload(href, file.fileName, true);
      }
    })();
  };

  return (
    <figure
      className={cn(
        "ai-file-card group relative my-2 flex w-full max-w-full items-center gap-3 overflow-hidden rounded-2xl border border-border/70 bg-card/90 p-3 shadow-sm transition-all duration-200 hover:border-cyan-500/40 hover:shadow-[0_14px_36px_-22px_rgba(99,102,241,0.6)]",
        className,
      )}
      data-file-type={file.type}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-cyan-500 via-indigo-500 to-fuchsia-500"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-indigo-500/10 blur-2xl transition-colors duration-300 group-hover:bg-fuchsia-500/20"
      />

      <span
        aria-hidden="true"
        className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-500/25 bg-gradient-to-br from-cyan-500/15 via-indigo-500/10 to-fuchsia-500/15 text-cyan-600 shadow-inner dark:text-cyan-300"
      >
        <FileText className="h-5 w-5" />
      </span>

      <figcaption className="relative min-w-0 flex-1">
        <p
          className="truncate text-[13px] font-semibold text-foreground"
          title={file.fileName}
        >
          {file.fileName}
        </p>
        <p className="mt-1 flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className="inline-flex shrink-0 items-center rounded-md border border-indigo-500/25 bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
            {typeLabel}
          </span>
          <span
            className="truncate font-mono text-[10px]"
            title={file.type}
          >
            {file.type}
          </span>
        </p>
      </figcaption>

      <a
        href={href}
        download={file.fileName}
        rel="noopener noreferrer"
        onClick={handleDownload}
        aria-label={`Télécharger ${file.fileName}`}
        className="ai-file-download relative inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-3 text-xs font-semibold text-white no-underline shadow-sm shadow-indigo-500/25 transition-all duration-200 hover:from-cyan-400 hover:to-indigo-400 hover:text-white hover:no-underline hover:shadow-[0_8px_20px_-8px_rgba(99,102,241,0.7)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-card"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Télécharger</span>
      </a>
    </figure>
  );
}
