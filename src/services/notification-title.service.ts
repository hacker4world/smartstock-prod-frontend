let baseTitle: string | null = null;
let pendingCount = 0;

function formatPendingTitle(count: number, base: string): string {
  const label = count > 1 ? "Nouvelles notifications" : "Nouvelle notification";
  return `(${count}) ${label} — ${base}`;
}

function restoreTitle(): void {
  if (typeof document !== "undefined" && baseTitle !== null) {
    document.title = baseTitle;
  }
  baseTitle = null;
  pendingCount = 0;
}

function handleTabReturn(): void {
  if (typeof document !== "undefined" && !document.hidden) {
    restoreTitle();
  }
}

/**
 * Marks the browser tab title as having new notifications. Only applies when
 * the page is hidden (user is on another tab/app); the title is restored as
 * soon as the tab becomes visible again.
 */
export function showPendingNotificationInTitle(): void {
  if (typeof document === "undefined" || !document.hidden) return;

  if (baseTitle === null) {
    baseTitle = document.title;
  }
  pendingCount += 1;
  document.title = formatPendingTitle(pendingCount, baseTitle);
}

/** Restores the original page title and clears the pending counter. */
export function resetNotificationTitle(): void {
  restoreTitle();
}

export function registerNotificationTitleListeners(): void {
  if (typeof document === "undefined") return;
  document.addEventListener("visibilitychange", handleTabReturn);
  if (typeof window !== "undefined") {
    window.addEventListener("focus", handleTabReturn);
  }
}

export function unregisterNotificationTitleListeners(): void {
  if (typeof document !== "undefined") {
    document.removeEventListener("visibilitychange", handleTabReturn);
  }
  if (typeof window !== "undefined") {
    window.removeEventListener("focus", handleTabReturn);
  }
}
