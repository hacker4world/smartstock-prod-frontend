import { Navigate } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";

/**
 * Landing redirect used by the "/" route.
 *
 * The former dashboard page has been removed, so authenticated users are sent
 * to the first page they are allowed to access instead of a blank root URL.
 */
const destinations: {
  path: string;
  permission: PermissionName | null;
}[] = [
  // The overview is available to every authenticated user, so it is the
  // default landing page. The remaining entries stay as a sensible fallback.
  { path: "/analytics", permission: null },
  { path: "/products", permission: PermissionName.ACCESS_PRODUCTS_PAGE },
  {
    path: "/inventory-corrections",
    permission: PermissionName.ACCESS_INVENTORY_CORRECTIONS_PAGE,
  },
  { path: "/imports/pending", permission: PermissionName.ACCESS_IMPORTS_PAGE },
  { path: "/exports/pending", permission: PermissionName.ACCESS_EXPORTS_PAGE },
  {
    path: "/article-requests/pending-requests",
    permission: PermissionName.ACCESS_PENDING_REQUESTS_PAGE,
  },
  {
    path: "/article-requests/confirmed-requests",
    permission: PermissionName.ACCESS_CONFIRMED_REQUESTS_PAGE,
  },
  {
    path: "/purchase-requests/pending",
    permission: PermissionName.ACCESS_PENDING_PURCHASE_REQUESTS_PAGE,
  },
  {
    path: "/purchase-requests/confirmed",
    permission: PermissionName.ACCESS_CONFIRMED_PURCHASE_REQUESTS_PAGE,
  },
  {
    path: "/article-returns/pending-returns",
    permission: PermissionName.ACCESS_RETURNS_PAGE,
  },
  { path: "/sites", permission: PermissionName.ACCESS_CONSTRUCTION_SITES_PAGE },
  { path: "/suppliers", permission: PermissionName.ACCESS_SUPPLIERS_PAGE },
  {
    path: "/manufacturers",
    permission: PermissionName.ACCESS_MANUFACTURERS_PAGE,
  },
  {
    path: "/config/warehouses",
    permission: PermissionName.ACCESS_WAREHOUSES_PAGE,
  },
  { path: "/config/units", permission: PermissionName.ACCESS_UNITS_PAGE },
  { path: "/config/tva", permission: PermissionName.ACCESS_TVA_PAGE },
  { path: "/classement/families", permission: PermissionName.ACCESS_FAMILIES_PAGE },
  {
    path: "/classement/subfamilies",
    permission: PermissionName.ACCESS_SUBFAMILIES_PAGE,
  },
  {
    path: "/classement/categories",
    permission: PermissionName.ACCESS_CATEGORIES_PAGE,
  },
  { path: "/calendar", permission: PermissionName.ACCESS_CALENDAR_PAGE },
  { path: "/notifications", permission: PermissionName.RECEIVE_NOTIFICATIONS },
  { path: "/permissions", permission: PermissionName.ACCESS_ROLES_PAGE },
  {
    path: "/account-management/confirmed",
    permission: PermissionName.ACCESS_CONFIRMED_ACCOUNTS_PAGE,
  },
  {
    path: "/account-management/pending",
    permission: PermissionName.ACCESS_PENDING_ACCOUNTS_PAGE,
  },
  {
    path: "/account-management/password-reset-requests",
    permission: PermissionName.ACCESS_PASSWORD_RESET_REQUESTS_PAGE,
  },
];

export function HomeRedirect() {
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);

  const destination = destinations.find(
    (item) => item.permission === null || permissionSet.has(item.permission),
  );

  return <Navigate to={destination?.path ?? "/ai-assistant"} replace />;
}
