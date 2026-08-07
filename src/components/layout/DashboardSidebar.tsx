import {
  Wrench,
  Bell,
  LayoutDashboard,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  CalendarSync,
  CircleUser,
  Box,
  Warehouse,
  Truck,
  HardHat,
  Factory,
  Bolt,
  Power,
  FileSpreadsheet,
  Package,
  Filter,
  Layers,
  TriangleAlert,
  ListChecks,
  ListRestart,
  PackageCheck,
  PackageX,
  Calendar,
  Lock,
  List,
} from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useState, useEffect, useMemo } from "react";
import logo from "@/assets/logo.jfif";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import { useQueryClient } from "@tanstack/react-query";
import { logout } from "@/services/account.service";

// ── Type for navigation items with optional permission ──
type NavItem = {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: PermissionName | null;
  children?: NavItem[];
};

const navigationItems: NavItem[] = [
  {
    title: "Tableau de bord",
    url: "/",
    icon: LayoutDashboard,
    permission: null,
  },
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
    title: "Chantiers",
    url: "/sites",
    icon: HardHat,
    permission: PermissionName.ACCESS_CONSTRUCTION_SITES_PAGE,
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
    ],
  },
  {
    title: "Classement Articles",
    url: "/classement",
    icon: Filter,
    children: [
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

export function DashboardSidebar() {
  const [collapsed, setCollapsed] = useState(false);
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
  const hasPermission = (perm: PermissionName | null | undefined): boolean => {
    if (perm == null) return true; // null → no permission required
    return permissionSet.has(perm);
  };

  // ── Filter navigation items based on permissions ──
  const visibleItems = useMemo(() => {
    return navigationItems.filter((item) => {
      // For parent items with children: visible only if at least one child is visible
      if (item.children) {
        return item.children.some((child) => hasPermission(child.permission));
      }

      // For leaf items without children: use their own permission
      return hasPermission(item.permission);
    });
  }, [permissionSet]);

  // ── Filter children of a parent item ──
  const visibleChildren = (children: NavItem[]): NavItem[] => {
    return children.filter((child) => hasPermission(child.permission));
  };

  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const clearAuth = useAuthStore((state) => state.clearAuth);

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // Even if the API call fails, we still log out locally
    }
    clearAuth();
    queryClient.clear(); // Clear all React Query cache
    navigate("/login");
  };

  useEffect(() => {
    if (collapsed) {
      setExpandedItem(null);
      return;
    }
    const activeParent = visibleItems.find((item) =>
      item.children?.some((child) => location.pathname === child.url),
    );
    if (activeParent) {
      setExpandedItem(activeParent.title);
    }
  }, [location.pathname, collapsed, visibleItems]);

  const handleToggle = (title: string) => {
    if (collapsed) return;
    setExpandedItem(expandedItem === title ? null : title);
  };

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300 ease-in-out",
        collapsed ? "w-20" : "w-72",
      )}
    >
      {/* Logo */}
      <div className="flex h-20 flex-shrink-0 items-center justify-between border-b border-sidebar-border px-6">
        {!collapsed && (
          <div className="flex items-center gap-3 animate-fade-in">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary overflow-hidden">
              <Package />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-foreground">
                SmartStock
              </h1>
              <p className="text-xs text-muted-foreground">
                Stock management solution
              </p>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-primary overflow-hidden">
            <img
              src={logo}
              alt="AutoRent Logo"
              className="h-full w-full object-cover"
            />
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-4">
        {visibleItems.map((item) => {
          const children = item.children
            ? visibleChildren(item.children)
            : undefined;
          const hasVisibleChildren = children && children.length > 0;

          const isChildActive = hasVisibleChildren
            ? children!.some((child) => location.pathname === child.url)
            : false;
          const isActive = location.pathname === item.url || isChildActive;
          const isExpanded = expandedItem === item.title;

          return (
            <div key={item.title}>
              {hasVisibleChildren ? (
                <button
                  onClick={() => handleToggle(item.title)}
                  className={cn(
                    "group flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-all duration-200",
                    "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    isActive
                      ? "bg-primary/10 text-primary border border-primary/20"
                      : "text-sidebar-foreground border border-transparent",
                    collapsed && "justify-center px-3",
                  )}
                >
                  <item.icon
                    className={cn(
                      "h-5 w-5 flex-shrink-0 transition-colors",
                      isActive
                        ? "text-primary"
                        : "text-sidebar-foreground group-hover:text-primary",
                    )}
                  />
                  {!collapsed && (
                    <>
                      <span className="flex-1 text-left truncate">
                        {item.title}
                      </span>
                      <ChevronRight
                        className={cn(
                          "h-4 w-4 flex-shrink-0 transition-transform duration-200",
                          isExpanded ? "rotate-90" : "rotate-0",
                        )}
                      />
                    </>
                  )}
                </button>
              ) : (
                <NavLink
                  to={item.url}
                  className={cn(
                    "group flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-all duration-200",
                    "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    isActive
                      ? "bg-primary/10 text-primary border border-primary/20"
                      : "text-sidebar-foreground border border-transparent",
                    collapsed && "justify-center px-3",
                  )}
                >
                  <item.icon
                    className={cn(
                      "h-5 w-5 flex-shrink-0 transition-colors",
                      isActive
                        ? "text-primary"
                        : "text-sidebar-foreground group-hover:text-primary",
                    )}
                  />
                  {!collapsed && <span className="truncate">{item.title}</span>}
                  {isActive && !collapsed && (
                    <div className="ml-auto h-2 w-2 rounded-full bg-primary animate-pulse-glow" />
                  )}
                </NavLink>
              )}

              {hasVisibleChildren && !collapsed && isExpanded && (
                <div className="ml-4 mt-1 flex flex-col gap-1 border-l border-sidebar-border pl-4">
                  {children!.map((child) => (
                    <NavLink
                      key={child.title}
                      to={child.url}
                      className={cn(
                        "group flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-all duration-200",
                        "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                        location.pathname === child.url
                          ? "bg-primary/10 text-primary border border-primary/20"
                          : "text-sidebar-foreground/70 border border-transparent",
                      )}
                    >
                      <child.icon className="h-4 w-4 flex-shrink-0" />
                      <span className="truncate">{child.title}</span>
                      {location.pathname === child.url && (
                        <div className="ml-auto h-2 w-2 rounded-full bg-primary animate-pulse-glow" />
                      )}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        <button
          onClick={handleLogout}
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
      </nav>

      {/* Collapse Button */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-24 flex h-6 w-6 items-center justify-center rounded-full border border-sidebar-border bg-sidebar text-muted-foreground shadow-lg transition-colors hover:bg-sidebar-accent hover:text-foreground"
      >
        {collapsed ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <ChevronLeft className="h-4 w-4" />
        )}
      </button>

      {/* Footer */}
      {!collapsed && (
        <div className="flex-shrink-0 border-t border-sidebar-border p-4">
          <div className="flex items-center gap-3 rounded-lg bg-secondary/50 p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
              <span className="text-sm font-medium text-foreground">
                {account
                  ? (
                      account.firstname.charAt(0) + account.lastname.charAt(0)
                    ).toUpperCase()
                  : "??"}
              </span>
            </div>
            <div className="flex-1 truncate">
              <p className="text-sm font-medium text-foreground">
                {account
                  ? `${account.firstname} ${account.lastname}`
                  : "Non connecté"}
              </p>
              <p className="text-xs text-muted-foreground">
                {account?.role?.name ?? "Aucun rôle"}
              </p>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
