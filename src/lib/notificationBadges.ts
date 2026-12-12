/**
 * Maps each notification type to the list page it refers to.
 * A green counter is shown on that sidebar link for every new notification
 * received, until the user visits the page.
 */
export const NOTIFICATION_BADGE_ROUTES: Record<string, string> = {
  "new-account": "/account-management/pending",
  "new-import": "/imports/pending",
  "new-export": "/exports/pending",
  "new-request": "/article-requests/pending-requests",
  "new-return": "/article-returns/pending-returns",
  "stock-alert": "/products",
};

export function badgeRouteForType(type: string): string | null {
  return NOTIFICATION_BADGE_ROUTES[type] ?? null;
}

/** True when the given route is the page (or a sub-page) the badge belongs to. */
export function isRouteWithin(pathname: string, route: string): boolean {
  return pathname === route || pathname.startsWith(`${route}/`);
}
