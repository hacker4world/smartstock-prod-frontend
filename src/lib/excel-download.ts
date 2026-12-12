import type { AxiosResponse } from "axios";
import { isAxiosError } from "axios";

const EXCEL_MIME_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/**
 * Export endpoints are requested with `responseType: "blob"`, so API error
 * bodies also arrive as a Blob instead of parsed JSON. Read and parse it to
 * surface the backend message, falling back to `fallback` otherwise.
 */
export async function getExcelExportErrorMessage(
  err: unknown,
  fallback: string,
): Promise<string> {
  if (isAxiosError(err)) {
    const data = err.response?.data;

    if (data instanceof Blob) {
      try {
        const parsed = JSON.parse(await data.text());
        if (parsed?.message) return parsed.message;
      } catch {
        // Not a JSON error payload — fall through to the fallback message.
      }
    } else if (data?.message) {
      return data.message;
    }

    if (!err.response) {
      return "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.";
    }
  }
  return fallback;
}

/** Saves a blob response as a file, using the server filename when exposed. */
export function saveExcelResponse(
  response: AxiosResponse<Blob>,
  fallbackFilename: string,
): void {
  const contentDisposition = response.headers?.["content-disposition"] as
    | string
    | undefined;
  const filename =
    contentDisposition?.match(/filename="?([^";]+)"?/i)?.[1] ?? fallbackFilename;

  const blob = new Blob([response.data], { type: EXCEL_MIME_TYPE });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
