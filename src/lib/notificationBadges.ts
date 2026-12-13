/**
 * Maps each notification type to the list page it refers to.
 * A green counter is shown on that sidebar link for every unseen notification
 * of that type, until the user visits the page.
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
  // Task completion notifications point to the construction sites page.
  "task-completed": "/sites",
};

/** Reverse map: page route → notification types that badge it. */
const NOTIFICATION_TYPES_BY_ROUTE: Record<string, string[]> = Object.entries(
  NOTIFICATION_BADGE_ROUTES,
).reduce<Record<string, string[]>>((acc, [type, route]) => {
  (acc[route] ??= []).push(type);
  return acc;
}, {});

export function badgeRouteForType(type: string): string | null {
  return NOTIFICATION_BADGE_ROUTES[type] ?? null;
}

/** Notification types whose badge should clear on the given page. */
export function typesForRoute(pathname: string): string[] {
  for (const [route, types] of Object.entries(NOTIFICATION_TYPES_BY_ROUTE)) {
    if (isRouteWithin(pathname, route)) return types;
  }
  return [];
}

/** True when the given route is the page (or a sub-page) the badge belongs to. */
export function isRouteWithin(pathname: string, route: string): boolean {
  return pathname === route || pathname.startsWith(`${route}/`);
}
