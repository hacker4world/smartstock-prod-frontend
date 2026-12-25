/**
 * Parser and normalizer for generated-document file cards emitted by the
 * SmartStock AI agent. The agent returns a file-card payload from the
 * `generate_document` tool and mirrors it in the final answer as a fenced
 * code block:
 *
 * ```file
 * {
 *   "fileName": "rapport-stock-2026-12-25.html",
 *   "type": "text/html",
 *   "url": "/uploads/ai-documents/generated/rapport-stock-2026-12-25.html"
 * }
 * ```
 *
 * The frontend renders it as a file card with a download button.
 */

export interface AiFileSpec {
  fileName: string;
  type: string;
  url: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function firstString(...values: unknown[]): string | undefined {
  for (const value of values) {
    const text = getString(value);
    if (text) return text;
  }
  return undefined;
}

/** Only http(s) URLs and root-relative paths are accepted for downloads. */
export function isSafeAiFileUrl(url: string): boolean {
  if (!url || /[\u0000-\u001f\u007f]/.test(url)) return false;
  if (url.startsWith("/")) return !url.startsWith("//");
  return /^https?:\/\//i.test(url);
}

function inferType(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".csv")) return "text/csv";
  if (lower.endsWith(".txt") || lower.endsWith(".md")) return "text/plain";
  if (lower.endsWith(".json")) return "application/json";
  return "fichier";
}

export function normalizeFileSpec(raw: unknown): AiFileSpec | null {
  if (!isRecord(raw)) return null;

  // Tool results are wrapped as { ok, asOf, data: {...} }; tolerate a model
  // that copies the wrapper (or a nested `data` object) into the file block.
  const source =
    !firstString(raw.fileName, raw.filename, raw.name, raw.file, raw.url) &&
    isRecord(raw.data)
      ? raw.data
      : raw;

  const fileName = firstString(
    source.fileName,
    source.filename,
    source.name,
    source.file,
  );
  if (!fileName || fileName.length > 300) return null;

  const url = firstString(
    source.url,
    source.downloadUrl,
    source.download_url,
    source.href,
  );
  if (!url || url.length > 2000 || !isSafeAiFileUrl(url)) return null;

  const type =
    firstString(
      source.type,
      source.mimeType,
      source.mime_type,
      source.mime,
      source.fileType,
    ) ?? inferType(fileName);

  return { fileName, type, url };
}

export function parseFileSpec(input: string): AiFileSpec | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  try {
    return normalizeFileSpec(JSON.parse(trimmed));
  } catch {
    return null;
  }
}

/**
 * Resolves a backend-relative `/uploads/...` URL against the API base URL so
 * the download works when the frontend and backend run on different origins.
 */
export function resolveAiFileUrl(
  url: string,
  baseUrl?: string,
): string {
  if (/^https?:\/\//i.test(url)) return url;
  const base = baseUrl?.trim().replace(/\/+$/, "");
  if (url.startsWith("/") && base) return `${base}${url}`;
  return url;
}

export function formatAiFileType(type: string, fileName: string): string {
  const combined = `${type} ${fileName}`.toLowerCase();
  if (combined.includes("html")) return "HTML";
  if (combined.includes("pdf")) return "PDF";
  if (/spreadsheet|excel|xlsx|csv/.test(combined)) return "Tableur";
  if (/wordprocessing|msword|docx/.test(combined)) return "Document";
  if (combined.includes("json")) return "JSON";
  if (/text\/plain|\.txt\b|\.md\b/.test(combined)) return "Texte";
  const subtype = type
    .split(";")[0]
    .split("/")
    .pop()
    ?.replace(/^vnd\./i, "")
    .trim();
  return subtype ? subtype.toUpperCase() : "FICHIER";
}
