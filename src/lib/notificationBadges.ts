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
  // Stock alerts are not tied to a creation flow, so they count on the
  // Notifications page instead of the Products page.
  "stock-alert": "/notifications",
  // Event reminders point to the calendar where the event is displayed.
  "event-reminder": "/calendar",
};

export function badgeRouteForType(type: string): string | null {
  return NOTIFICATION_BADGE_ROUTES[type] ?? null;
}

/** True when the given route is the page (or a sub-page) the badge belongs to. */
export function isRouteWithin(pathname: string, route: string): boolean {
  return pathname === route || pathname.startsWith(`${route}/`);
}
