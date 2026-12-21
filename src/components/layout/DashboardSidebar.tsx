import {
  Bell,
  Bolt,
  Box,
  Calendar,
  CalendarSync,
  ChevronLeft,
  ChevronRight,
  CircleUser,
  ClipboardCheck,
  Factory,
  FileSpreadsheet,
  HardHat,
  KeyRound,
  Layers,
  ListChecks,
  ListRestart,
  Lock,
  Package,
  PackageCheck,
  PackageX,
  Percent,
  Power,
  ShoppingCart,
  TriangleAlert,
  Truck,
  Warehouse,
  Wrench,
  X,
} from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useCallback, useEffect, useMemo, useState } from "react";
import logo from "@/assets/logo.jfif";
import { useAuthStore } from "@/store/authStore";
import { useNotificationStore } from "@/store/notificationStore";
import { badgeRouteForType, typesForRoute } from "@/lib/notificationBadges";
import { PermissionName } from "@/models/permissions.enum";
import { useQueryClient } from "@tanstack/react-query";
import { logout } from "@/services/account.service";
import { markAllNotificationsSeen } from "@/services/notifications.service";
import type { Account } from "@/models/Account.model";

// ── Type for navigation items with optional permission ──
type NavItem = {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: PermissionName | null;
  children?: NavItem[];
};

// ── Navigation configuration ──
const navigationItems: NavItem[] = [
  {
    title: "Comptes",
    url: "/account-management",
    icon: CircleUser,
    children: [
      {
        title: "Comptes confirmés",
        url: "/account-management/confirmed",
        icon: ClipboardCheck,
        permission: PermissionName.ACCESS_CONFIRMED_ACCOUNTS_PAGE,
      },
      {
        title: "Comptes en attentes",
        url: "/account-management/pending",
        icon: CalendarSync,
        permission: PermissionName.ACCESS_PENDING_ACCOUNTS_PAGE,
      },
      {
        title: "Demandes de réinitialisation",
        url: "/account-management/password-reset-requests",
        icon: KeyRound,
        permission: PermissionName.ACCESS_PASSWORD_RESET_REQUESTS_PAGE,
      },
    ],
  },
  {
    title: "Produits",
    url: "/products",
    icon: Box,
    permission: PermissionName.ACCESS_PRODUCTS_PAGE,
  },
  {
    title: "Gestion des Entrées",
    url: "/imports",
    icon: Warehouse,
    children: [
      {
        title: "Entrées en attentes",
        url: "/imports/pending",
        icon: Box,
        permission: PermissionName.ACCESS_IMPORTS_PAGE,
      },
      {
        title: "Entrées confirmés",
        url: "/imports/confirmed",
        icon: Box,
        permission: PermissionName.ACCESS_IMPORTS_PAGE,
      },
    ],
  },
  {
    title: "Gestion des Sorties",
    url: "/exports",
    icon: Truck,
    children: [
      {
        title: "Sorties en attentes",
        url: "/exports/pending",
        icon: PackageX,
        permission: PermissionName.ACCESS_EXPORTS_PAGE,
      },
      {
        title: "Sorties confirmées",
        url: "/exports/confirmed",
        icon: PackageCheck,
        permission: PermissionName.ACCESS_EXPORTS_PAGE,
      },
    ],
  },
  {
    title: "Demandes d'Articles",
    url: "/article-requests",
    icon: Layers,
    children: [
      {
        title: "Demandes en attentes",
        url: "/article-requests/pending-requests",
        icon: ListRestart,
        permission: PermissionName.ACCESS_REQUESTS_PAGE,
      },
      {
        title: "Demandes confirmés",
        url: "/article-requests/confirmed-requests",
        icon: ListChecks,
        permission: PermissionName.ACCESS_REQUESTS_PAGE,
      },
    ],
  },
  {
    title: "Retours d'Articles",
    url: "/article-returns",
    icon: TriangleAlert,
    children: [
      {
        title: "Retours en attentes",
        url: "/article-returns/pending-returns",
        icon: PackageX,
        permission: PermissionName.ACCESS_RETURNS_PAGE,
      },
      {
        title: "Retours confirmés",
        url: "/article-returns/confirmed-returns",
        icon: PackageCheck,
        permission: PermissionName.ACCESS_RETURNS_PAGE,
      },
    ],
  },
  {
    title: "Demandes d'Achat",
    url: "/purchase-requests",
    icon: ShoppingCart,
    children: [
      {
        title: "Demandes d’achat en attente",
        url: "/purchase-requests/pending",
        icon: ListRestart,
        permission: PermissionName.ACCESS_PURCHASE_REQUESTS_PAGE,
      },
      {
        title: "Demandes d’achat confirmées",
        url: "/purchase-requests/confirmed",
        icon: ListChecks,
        permission: PermissionName.ACCESS_PURCHASE_REQUESTS_PAGE,
      },
    ],
  },
  {
    title: "Chantiers",
    url: "/sites",
    icon: HardHat,
    permission: PermissionName.ACCESS_CONSTRUCTION_SITES_PAGE,
  },
  {
    title: "Configuration",
    url: "/config",
    icon: Wrench,
    children: [
      {
        title: "Dépots",
        url: "/config/warehouses",
        icon: Bolt,
        permission: PermissionName.ACCESS_WAREHOUSES_PAGE,
      },
      {
        title: "Unités",
        url: "/config/units",
        icon: Bolt,
        permission: PermissionName.ACCESS_UNITS_PAGE, // no dedicated ACCESS_UNITS_PAGE exists; all auth users can view
      },
      {
        title: "TVA",
        url: "/config/tva",
        icon: Percent,
        permission: PermissionName.ACCESS_TVA_PAGE,
      },
      {
        title: "Familles",
        url: "/classement/families",
        icon: ClipboardCheck,
        permission: PermissionName.ACCESS_FAMILIES_PAGE,
      },
      {
        title: "Sous Familles",
        url: "/classement/subfamilies",
        icon: ClipboardCheck,
        permission: PermissionName.ACCESS_SUBFAMILIES_PAGE,
      },
      {
        title: "Catégories",
        url: "/classement/categories",
        icon: ClipboardCheck,
        permission: PermissionName.ACCESS_CATEGORIES_PAGE,
      },
      {
        title: "Fournisseurs",
        url: "/suppliers",
        icon: FileSpreadsheet,
        permission: PermissionName.ACCESS_SUPPLIERS_PAGE,
      },
      {
        title: "Fabricants",
        url: "/manufacturers",
        icon: Factory,
        permission: PermissionName.ACCESS_MANUFACTURERS_PAGE,
      },
    ],
  },
  {
    title: "Calendrier",
    url: "/calendar",
    icon: Calendar,
    permission: PermissionName.ACCESS_CALENDAR_PAGE,
  },
  {
    title: "Gestion des permissions",
    url: "/permissions",
    icon: Lock,
    permission: PermissionName.ACCESS_ROLES_PAGE,
  },
  {
    title: "Notifications",
    url: "/notifications",
    icon: Bell,
    permission: PermissionName.ACCESS_NOTIFICATIONS_PAGE,
  },
];

// ── Shared styling helpers ──
const navItemBaseClass =
  "group flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-all duration-200 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";

const navItemStateClass = (isActive: boolean, isChild = false) =>
  isActive
    ? "bg-primary/10 text-primary border border-primary/20"
    : isChild
      ? "text-sidebar-foreground/70 border border-transparent"
      : "text-sidebar-foreground border border-transparent";

const navIconClass = (isActive: boolean) =>
  cn(
    "h-5 w-5 flex-shrink-0 transition-colors",
    isActive ? "text-primary" : "text-sidebar-foreground group-hover:text-primary",
  );

// ── Sub-components ──
function SidebarLogo({
  collapsed,
  onCloseMobile,
}: {
  collapsed: boolean;
  onCloseMobile?: () => void;
}) {
  return (
    <div className="flex h-20 flex-shrink-0 items-center justify-between border-b border-sidebar-border px-6">
      <div className={cn("flex items-center gap-3", collapsed && "mx-auto")}>
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground overflow-hidden">
          <Package className="h-5 w-5" />
        </div>
        {!collapsed && (
          <div className="animate-fade-in">
            <h1 className="text-lg font-semibold text-foreground">
              SmartStock
            </h1>
            <p className="text-xs text-muted-foreground">
              Solution du management stock
            </p>
          </div>
        )}
      </div>
      {onCloseMobile && (
        <button
          type="button"
          onClick={onCloseMobile}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground lg:hidden"
          aria-label="Fermer le menu"
        >
          <X className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}

function NavBadge({ count }: { count: number }) {
  if (count <= 0) return null;

  return (
    <span
      title={`${count} nouvelle${count > 1 ? "s" : ""} notification${count > 1 ? "s" : ""}`}
      className="animate-badge-glow flex h-5 min-w-5 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500 px-1.5 text-[11px] font-semibold leading-none text-white shadow-sm"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

function SidebarChildItem({
  child,
  badgeCount,
  onNavigate,
}: {
  child: NavItem;
  badgeCount: number;
  onNavigate?: () => void;
}) {
  const location = useLocation();
  const isActive = location.pathname === child.url;

  return (
    <NavLink
      to={child.url}
      onClick={onNavigate}
      className={cn(
        "group flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-all duration-200",
        "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        navItemStateClass(isActive, true),
      )}
    >
      <child.icon className="h-4 w-4 flex-shrink-0" />
      <span className="truncate">{child.title}</span>
      <span className="ml-auto flex items-center gap-2">
        <NavBadge count={badgeCount} />
        {isActive && (
          <span className="h-2 w-2 rounded-full bg-primary animate-pulse-glow" />
        )}
      </span>
    </NavLink>
  );
}

function SidebarNavItem({
  item,
  childItems,
  badges,
  childBadgeCount,
  collapsed,
  isExpanded,
  isActive,
  onToggle,
  onNavigate,
}: {
  item: NavItem;
  childItems: NavItem[];
  badges: Record<string, number>;
  childBadgeCount: number;
  collapsed: boolean;
  isExpanded: boolean;
  isActive: boolean;
  onToggle: (title: string) => void;
  onNavigate?: () => void;
}) {
  const hasChildren = childItems.length > 0;

  // Leaf item → plain link
  if (!hasChildren) {
    const badgeCount = badges[item.url] ?? 0;

    return (
      <NavLink
        to={item.url}
        onClick={onNavigate}
        className={cn(
          navItemBaseClass,
          navItemStateClass(isActive),
          collapsed && "justify-center px-3",
        )}
      >
        {collapsed ? (
          <span className="relative flex items-center justify-center">
            <item.icon className={navIconClass(isActive)} />
            {badgeCount > 0 && (
              <span className="animate-badge-glow absolute -right-1.5 -top-1.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-sidebar" />
            )}
          </span>
        ) : (
          <item.icon className={navIconClass(isActive)} />
        )}
        {!collapsed && (
          <>
            <span className="truncate">{item.title}</span>
            <span className="ml-auto flex items-center gap-2">
              <NavBadge count={badgeCount} />
              {isActive && (
                <span className="h-2 w-2 rounded-full bg-primary animate-pulse-glow" />
              )}
            </span>
          </>
        )}
      </NavLink>
    );
  }

  // Parent item → toggle button + expandable children
  const showAggregateBadge = !isExpanded || collapsed;

  return (
    <>
      <button
        onClick={() => onToggle(item.title)}
        className={cn(
          navItemBaseClass,
          navItemStateClass(isActive),
          collapsed && "justify-center px-3",
        )}
      >
        {collapsed ? (
          <span className="relative flex items-center justify-center">
            <item.icon className={navIconClass(isActive)} />
            {showAggregateBadge && childBadgeCount > 0 && (
              <span className="animate-badge-glow absolute -right-1.5 -top-1.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-sidebar" />
            )}
          </span>
        ) : (
          <item.icon className={navIconClass(isActive)} />
        )}
        {!collapsed && (
          <>
            <span className="flex-1 text-left truncate">{item.title}</span>
            {showAggregateBadge && <NavBadge count={childBadgeCount} />}
            <ChevronRight
              className={cn(
                "h-4 w-4 flex-shrink-0 transition-transform duration-200",
                isExpanded ? "rotate-90" : "rotate-0",
              )}
            />
          </>
        )}
      </button>
      {!collapsed && isExpanded && (
        <div className="ml-4 mt-1 flex flex-col gap-1 border-l border-sidebar-border pl-4">
          {childItems.map((child) => (
            <SidebarChildItem
              key={child.title}
              child={child}
              badgeCount={badges[child.url] ?? 0}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </>
  );
}

function SidebarLogoutButton({
  collapsed,
  onLogout,
}: {
  collapsed: boolean;
  onLogout: () => void;
}) {
  return (
    <button
      onClick={onLogout}
      className={cn(
        "group flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-all duration-200",
        "hover:bg-red-500/10 hover:text-red-500",
        "text-sidebar-foreground border border-transparent",
        collapsed && "justify-center px-3",
      )}
    >
      <Power className="h-5 w-5 flex-shrink-0" />
      {!collapsed && <span className="truncate">Se déconnecter</span>}
    </button>
  );
}

function SidebarCollapseButton({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={collapsed ? "Déplier la barre latérale" : "Replier la barre latérale"}
      className="absolute -right-3 top-24 hidden h-6 w-6 items-center justify-center rounded-full border border-sidebar-border bg-sidebar text-muted-foreground shadow-lg transition-colors hover:bg-sidebar-accent hover:text-foreground lg:flex"
    >
      {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
    </button>
  );
}

function SidebarFooter({ account }: { account: Account | null }) {
  return (
    <div className="flex-shrink-0 border-t border-sidebar-border p-4">
      <div className="flex items-center gap-3 rounded-lg bg-secondary/50 p-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
          <span className="text-sm font-medium text-foreground">
            {account ? (account.firstname.charAt(0) + account.lastname.charAt(0)).toUpperCase() : "??"}
          </span>
        </div>
        <div className="flex-1 truncate">
          <p className="text-sm font-medium text-foreground">
            {account ? `${account.firstname} ${account.lastname}` : "Non connecté"}
          </p>
          <p className="text-xs text-muted-foreground">{account?.role?.name ?? "Aucun rôle"}</p>
        </div>
      </div>
    </div>
  );
}

function SidebarNav({
  items,
  collapsed,
  expandedItem,
  onToggle,
  onLogout,
  onNavigate,
}: {
  items: NavItem[];
  collapsed: boolean;
  expandedItem: string | null;
  onToggle: (title: string) => void;
  onLogout: () => void;
  onNavigate?: () => void;
}) {
  const location = useLocation();
  const notifications = useNotificationStore((state) => state.notifications);
  const markTypesAsSeen = useNotificationStore((state) => state.markTypesAsSeen);

  // Badge counts are derived from the per-user unseen notifications.
  const badges = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const notification of notifications) {
      if (notification.isSeen) continue;
      const route = badgeRouteForType(notification.type);
      if (!route) continue;
      counts[route] = (counts[route] ?? 0) + 1;
    }
    return counts;
  }, [notifications]);

  // Opening a page marks its notification type(s) as seen for this user.
  useEffect(() => {
    const types = typesForRoute(location.pathname);
    if (types.length === 0) return;

    const unseenCounts = useNotificationStore.getState().unseenCountByType;
    const typesToMark = types.filter((type) => (unseenCounts[type] ?? 0) > 0);
    if (typesToMark.length === 0) return;

    Promise.all(typesToMark.map((type) => markAllNotificationsSeen(type)))
      .then(() => markTypesAsSeen(typesToMark))
      .catch(() => {
        // Keep the badges on failure; the next visit retries.
      });
  }, [location.pathname, markTypesAsSeen]);

  return (
    <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-4">
      {items.map((item) => {
        const childItems = item.children ?? [];
        const isChildActive = childItems.some((child) => location.pathname === child.url);
        const isActive = location.pathname === item.url || isChildActive;
        const isExpanded = expandedItem === item.title;
        const childBadgeCount = childItems.reduce(
          (sum, child) => sum + (badges[child.url] ?? 0),
          0,
        );

        return (
          <div key={item.title}>
            <SidebarNavItem
              item={item}
              childItems={childItems}
              badges={badges}
              childBadgeCount={childBadgeCount}
              collapsed={collapsed}
              isExpanded={isExpanded}
              isActive={isActive}
              onToggle={onToggle}
              onNavigate={onNavigate}
            />
          </div>
        );
      })}
      <SidebarLogoutButton collapsed={collapsed} onLogout={onLogout} />
    </nav>
  );
}

// ── Main component ──
interface DashboardSidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function DashboardSidebar({
  collapsed: controlledCollapsed,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
}: DashboardSidebarProps) {
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const collapsed = controlledCollapsed ?? internalCollapsed;
  const handleToggleCollapse =
    onToggleCollapse ?? (() => setInternalCollapsed((prev) => !prev));

  // On mobile/tablet drawer mode, always render full labels even if desktop was collapsed.
  const effectiveCollapsed = collapsed && !mobileOpen;

  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const location = useLocation();

  const account = useAuthStore((state) => state.account);
  const permissions = useAuthStore((state) => state.permissions);

  // ── Build a Set of permission names the user has ──
  const permissionSet = useMemo(
    () => new Set(permissions?.map((p) => p.name) ?? []),
    [permissions],
  );

  // ── Check if the user has a specific permission ──
  const hasPermission = useCallback(
    (perm: PermissionName | null | undefined): boolean => {
      if (perm == null) return true; // null → no permission required
      return permissionSet.has(perm);
    },
    [permissionSet],
  );

  // ── Filter navigation items based on permissions ──
  const visibleItems = useMemo(
    () =>
      navigationItems.filter((item) =>
        item.children
          ? item.children.some((child) => hasPermission(child.permission))
          : hasPermission(item.permission),
      ),
    [hasPermission],
  );

  // ── Filter children of a parent item ──
  const visibleChildren = useCallback(
    (children: NavItem[]): NavItem[] =>
      children.filter((child) => hasPermission(child.permission)),
    [hasPermission],
  );

  // ── Navigation items with permission-filtered children ──
  const navItems = useMemo(
    () =>
      visibleItems.map((item) => ({
        ...item,
        children: item.children ? visibleChildren(item.children) : undefined,
      })),
    [visibleItems, visibleChildren],
  );

  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const resetNotifications = useNotificationStore((state) => state.reset);

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // Even if the API call fails, we still log out locally
    }
    clearAuth();
    resetNotifications();
    queryClient.clear(); // Clear all React Query cache
    navigate("/login");
  };

  useEffect(() => {
    if (effectiveCollapsed) {
      setExpandedItem(null);
      return;
    }
    const activeParent = visibleItems.find((item) =>
      item.children?.some((child) => location.pathname === child.url),
    );
    if (activeParent) {
      setExpandedItem(activeParent.title);
    }
  }, [location.pathname, effectiveCollapsed, visibleItems]);

  const handleToggle = (title: string) => {
    if (effectiveCollapsed) return;
    setExpandedItem(expandedItem === title ? null : title);
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={cn(
          "fixed left-0 top-0 z-40 flex h-screen w-72 flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300 ease-in-out",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          collapsed ? "lg:w-20" : "lg:w-72",
        )}
      >
        <SidebarLogo collapsed={effectiveCollapsed} onCloseMobile={onCloseMobile} />

        {/* Navigation */}
        <SidebarNav
          items={navItems}
          collapsed={effectiveCollapsed}
          expandedItem={expandedItem}
          onToggle={handleToggle}
          onLogout={handleLogout}
          onNavigate={onCloseMobile}
        />

        {/* Collapse Button (Desktop) */}
        <SidebarCollapseButton collapsed={collapsed} onToggle={handleToggleCollapse} />

        {/* Footer */}
        {!effectiveCollapsed && <SidebarFooter account={account} />}
      </aside>
    </>
  );
}
