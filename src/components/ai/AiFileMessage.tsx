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
        "ai-file-card my-2 flex w-full max-w-full items-center gap-3 overflow-hidden rounded-xl border border-border/80 bg-card/85 px-3.5 py-3 shadow-sm",
        className,
      )}
      data-file-type={file.type}
    >
      <span
        aria-hidden="true"
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
      >
        <FileText className="h-5 w-5" />
      </span>

      <figcaption className="min-w-0 flex-1">
        <p
          className="truncate text-xs font-semibold text-foreground"
          title={file.fileName}
        >
          {file.fileName}
        </p>
        <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[10px] text-muted-foreground">
          <span className="inline-flex shrink-0 items-center rounded-md border border-border/70 bg-muted/60 px-1.5 py-0.5 font-semibold uppercase tracking-wide">
            {typeLabel}
          </span>
          <span className="truncate" title={file.type}>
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
        className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-500 px-2.5 text-[11px] font-semibold text-white shadow-sm transition-all hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Télécharger</span>
      </a>
    </figure>
  );
}
