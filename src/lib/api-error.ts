import axios from "axios";

/**
 * Returns true when an error represents a missing resource (HTTP 404) or an
 * invalid/non-existent identifier, so callers can render the 404 page.
 */
export function isNotFoundError(error: unknown): boolean {
  if (axios.isAxiosError(error) && error.response?.status === 404) {
    return true;
  }

  const message =
    typeof error === "string"
      ? error
      : error instanceof Error
        ? error.message
        : "";

  return /introuvable|not found/i.test(message);
}

/** Returns true for positive, finite numeric identifiers. */
export function isValidId(id: number): boolean {
  return Number.isFinite(id) && id > 0;
}
