import {
  ArrowUpRight,
  Bell,
  Bolt,
  Box,
  Calendar,
  CalendarSync,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleUser,
  ClipboardCheck,
  Code2,
  Factory,
  FileSpreadsheet,
  HardHat,
  KeyRound,
  Layers,
  ListChecks,
  ListRestart,
  Lock,
  LogOut,
  Package,
  PackageCheck,
  PackageX,
  Percent,
  Search,
  ShoppingCart,
  Sparkles,
  TriangleAlert,
  Truck,
  Warehouse,
  Wrench,
  X,
} from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { LucideIcon } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useNotificationStore } from "@/store/notificationStore";
import { badgeRouteForType, isRouteWithin, typesForRoute } from "@/lib/notificationBadges";
import { PermissionName } from "@/models/permissions.enum";
import { useQueryClient } from "@tanstack/react-query";
import { logout } from "@/services/account.service";
import { markAllNotificationsSeen } from "@/services/notifications.service";
import type { Account } from "@/models/Account.model";
import { PrismMascot } from "@/components/ai/AiAgentWidget";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// ── Navigation model ──
type NavSectionId = "operations" | "field" | "admin";

type NavItem = {
  title: string;
  url: string;
  icon: LucideIcon;
  permission?: PermissionName | null;
  section: NavSectionId;
  children?: NavItem[];
};

const NAV_SECTIONS: { id: NavSectionId; label: string }[] = [
  { id: "operations", label: "Opérations" },
  { id: "field", label: "Terrain" },
  { id: "admin", label: "Administration" },
];

// ── Navigation configuration ──
const navigationItems: NavItem[] = [
  {
    title: "Produits",
    url: "/products",
    icon: Box,
    permission: PermissionName.ACCESS_PRODUCTS_PAGE,
    section: "operations",
  },
  {
    title: "Gestion des Entrées",
    url: "/imports",
    icon: Warehouse,
    section: "operations",
    children: [
      {
        title: "Entrées en attentes",
        url: "/imports/pending",
        icon: Box,
        permission: PermissionName.ACCESS_IMPORTS_PAGE,
        section: "operations",
      },
      {
        title: "Entrées confirmés",
        url: "/imports/confirmed",
        icon: PackageCheck,
        permission: PermissionName.ACCESS_IMPORTS_PAGE,
        section: "operations",
      },
    ],
  },
  {
    title: "Gestion des Sorties",
    url: "/exports",
    icon: Truck,
    section: "operations",
    children: [
      {
        title: "Sorties en attentes",
        url: "/exports/pending",
        icon: PackageX,
        permission: PermissionName.ACCESS_EXPORTS_PAGE,
        section: "operations",
      },
      {
        title: "Sorties confirmées",
        url: "/exports/confirmed",
        icon: PackageCheck,
        permission: PermissionName.ACCESS_EXPORTS_PAGE,
        section: "operations",
      },
    ],
  },
  {
    title: "Demandes d'Articles",
    url: "/article-requests",
    icon: Layers,
    section: "operations",
    children: [
      {
        title: "Demandes en attentes",
        url: "/article-requests/pending-requests",
        icon: ListRestart,
        permission: PermissionName.ACCESS_PENDING_REQUESTS_PAGE,
        section: "operations",
      },
      {
        title: "Demandes confirmés",
        url: "/article-requests/confirmed-requests",
        icon: ListChecks,
        permission: PermissionName.ACCESS_CONFIRMED_REQUESTS_PAGE,
        section: "operations",
      },
    ],
  },
  {
    title: "Retours d'Articles",
    url: "/article-returns",
    icon: TriangleAlert,
    section: "operations",
    children: [
      {
        title: "Retours en attentes",
        url: "/article-returns/pending-returns",
        icon: PackageX,
        permission: PermissionName.ACCESS_RETURNS_PAGE,
        section: "operations",
      },
      {
        title: "Retours confirmés",
        url: "/article-returns/confirmed-returns",
        icon: PackageCheck,
        permission: PermissionName.ACCESS_RETURNS_PAGE,
        section: "operations",
      },
    ],
  },
  {
    title: "Demandes d'Achat",
    url: "/purchase-requests",
    icon: ShoppingCart,
    section: "operations",
    children: [
      {
        title: "Demandes d’achat en attente",
        url: "/purchase-requests/pending",
        icon: ListRestart,
        permission: PermissionName.ACCESS_PENDING_PURCHASE_REQUESTS_PAGE,
        section: "operations",
      },
      {
        title: "Demandes d’achat confirmées",
        url: "/purchase-requests/confirmed",
        icon: ListChecks,
        permission: PermissionName.ACCESS_CONFIRMED_PURCHASE_REQUESTS_PAGE,
        section: "operations",
      },
    ],
  },
  {
    title: "Chantiers",
    url: "/sites",
    icon: HardHat,
    permission: PermissionName.ACCESS_CONSTRUCTION_SITES_PAGE,
    section: "field",
  },
  {
    title: "Calendrier",
    url: "/calendar",
    icon: Calendar,
    permission: PermissionName.ACCESS_CALENDAR_PAGE,
    section: "field",
  },
  {
    title: "Comptes",
    url: "/account-management",
    icon: CircleUser,
    section: "admin",
    children: [
      {
        title: "Comptes confirmés",
        url: "/account-management/confirmed",
        icon: ClipboardCheck,
        permission: PermissionName.ACCESS_CONFIRMED_ACCOUNTS_PAGE,
        section: "admin",
      },
      {
        title: "Comptes en attentes",
        url: "/account-management/pending",
        icon: CalendarSync,
        permission: PermissionName.ACCESS_PENDING_ACCOUNTS_PAGE,
        section: "admin",
      },
      {
        title: "Demandes de réinitialisation",
        url: "/account-management/password-reset-requests",
        icon: KeyRound,
        permission: PermissionName.ACCESS_PASSWORD_RESET_REQUESTS_PAGE,
        section: "admin",
      },
    ],
  },
  {
    title: "Assistant IA",
    url: "/config/ai",
    icon: Sparkles,
    section: "admin",
  },
  {
    title: "Configuration",
    url: "/config",
    icon: Wrench,
    section: "admin",
    children: [
      {
        title: "Dépots",
        url: "/config/warehouses",
        icon: Warehouse,
        permission: PermissionName.ACCESS_WAREHOUSES_PAGE,
        section: "admin",
      },
      {
        title: "Unités",
        url: "/config/units",
        icon: Bolt,
        permission: PermissionName.ACCESS_UNITS_PAGE,
        section: "admin",
      },
      {
        title: "TVA",
        url: "/config/tva",
        icon: Percent,
        permission: PermissionName.ACCESS_TVA_PAGE,
        section: "admin",
      },
      {
        title: "Familles",
        url: "/classement/families",
        icon: Layers,
        permission: PermissionName.ACCESS_FAMILIES_PAGE,
        section: "admin",
      },
      {
        title: "Sous Familles",
        url: "/classement/subfamilies",
        icon: Layers,
        permission: PermissionName.ACCESS_SUBFAMILIES_PAGE,
        section: "admin",
      },
      {
        title: "Catégories",
        url: "/classement/categories",
        icon: Layers,
        permission: PermissionName.ACCESS_CATEGORIES_PAGE,
        section: "admin",
      },
      {
        title: "Fournisseurs",
        url: "/suppliers",
        icon: FileSpreadsheet,
        permission: PermissionName.ACCESS_SUPPLIERS_PAGE,
        section: "admin",
      },
      {
        title: "Fabricants",
        url: "/manufacturers",
        icon: Factory,
        permission: PermissionName.ACCESS_MANUFACTURERS_PAGE,
        section: "admin",
      },
    ],
  },
  {
    title: "Gestion des permissions",
    url: "/permissions",
    icon: Lock,
    permission: PermissionName.ACCESS_ROLES_PAGE,
    section: "admin",
  },
  {
    title: "Notifications",
    url: "/notifications",
    icon: Bell,
    permission: PermissionName.ACCESS_NOTIFICATIONS_PAGE,
    section: "admin",
  },
];

// ── Shared styling helpers ──
const rowBaseClass =
  "group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-primary/40";

const rowStateClass = (isActive: boolean) =>
  isActive
    ? "bg-gradient-to-r from-primary/15 via-primary/10 to-primary/[0.04] text-primary ring-1 ring-inset ring-primary/15"
    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";

const iconStateClass = (isActive: boolean) =>
  cn(
    "h-[18px] w-[18px] shrink-0 transition-colors duration-200",
    isActive
      ? "text-primary"
      : "text-muted-foreground/80 group-hover:text-sidebar-accent-foreground",
  );

// ── Small UI primitives ──
function NavBadge({ count, className }: { count: number; className?: string }) {
  if (count <= 0) return null;

  return (
    <span
      title={`${count} nouvelle${count > 1 ? "s" : ""} notification${count > 1 ? "s" : ""}`}
      className={cn(
        "flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-emerald-500 px-1.5 text-[10.5px] font-bold leading-none text-white shadow-[0_0_10px_-2px_rgb(16_185_129/0.75)] ring-1 ring-emerald-400/40",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

function CollapsedBadgeDot() {
  return (
    <span className="pointer-events-none absolute -right-1 -top-1 flex h-2.5 w-2.5">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-sidebar" />
    </span>
  );
}

function CollapsedTooltipContent({
  label,
  count,
}: {
  label: string;
  count?: number;
}) {
  return (
    <TooltipContent
      side="right"
      sideOffset={16}
      className="flex items-center gap-2 rounded-lg border-sidebar-border bg-popover px-2.5 py-1.5 text-xs font-medium shadow-xl"
    >
      <span>{label}</span>
      <NavBadge count={count ?? 0} />
    </TooltipContent>
  );
}

function getInitials(account: Account | null) {
  if (!account) return "?";
  const initials =
    (account.firstname?.[0] ?? "") + (account.lastname?.[0] ?? "");
  return initials ? initials.toUpperCase() : "?";
}

// ── Sub-components ──
function SidebarLogo({
  collapsed,
  onCloseMobile,
}: {
  collapsed: boolean;
  onCloseMobile?: () => void;
}) {
  return (
    <div
      className={cn(
        "relative flex h-[68px] shrink-0 items-center border-b border-sidebar-border/80",
        collapsed ? "justify-center px-0" : "gap-3 px-5",
      )}
    >
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-emerald-600 text-primary-foreground shadow-lg shadow-primary/25 ring-1 ring-inset ring-white/15">
        <Package className="h-[21px] w-[21px]" strokeWidth={2.2} />
      </div>
      {!collapsed && (
        <div className="min-w-0 animate-fade-in">
          <h1 className="truncate text-[17px] font-bold leading-tight tracking-tight text-foreground">
            SmartStock
          </h1>
          <p className="truncate text-[11px] font-medium text-muted-foreground/80">
            Gestion de stock
          </p>
        </div>
      )}
      {onCloseMobile && (
        <button
          type="button"
          onClick={onCloseMobile}
          className="absolute right-3 flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground lg:hidden"
          aria-label="Fermer le menu"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

function SidebarChildItem({
  child,
  badgeCount,
  focusable,
  onNavigate,
}: {
  child: NavItem;
  badgeCount: number;
  focusable: boolean;
  onNavigate?: () => void;
}) {
  const location = useLocation();
  const isActive = isRouteWithin(location.pathname, child.url);

  return (
    <NavLink
      to={child.url}
      onClick={onNavigate}
      tabIndex={focusable ? undefined : -1}
      className={cn(
        "group/child relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-primary/40",
        isActive
          ? "bg-primary/10 font-semibold text-primary"
          : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
      )}
    >
      {isActive && (
        <span className="absolute -left-[13px] top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-primary shadow-[0_0_8px_hsl(var(--primary))]" />
      )}
      <child.icon
        className={cn(
          "h-4 w-4 shrink-0 transition-colors",
          isActive
            ? "text-primary"
            : "text-muted-foreground/70 group-hover/child:text-sidebar-accent-foreground",
        )}
        strokeWidth={isActive ? 2.2 : 1.9}
      />
      <span className="truncate">{child.title}</span>
      {badgeCount > 0 && (
        <span className="ml-auto flex items-center">
          <NavBadge count={badgeCount} />
        </span>
      )}
    </NavLink>
  );
}

function CollapsedParentItem({
  item,
  childItems,
  badges,
  isActive,
  childBadgeCount,
  onNavigate,
}: {
  item: NavItem;
  childItems: NavItem[];
  badges: Record<string, number>;
  isActive: boolean;
  childBadgeCount: number;
  onNavigate?: () => void;
}) {
  const location = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={item.title}
          aria-expanded={open}
          className={cn(
            rowBaseClass,
            rowStateClass(isActive),
            "justify-center px-0 py-2.5",
          )}
        >
          <span className="relative flex items-center justify-center">
            <item.icon
              className={iconStateClass(isActive)}
              strokeWidth={isActive ? 2.2 : 1.9}
            />
            {childBadgeCount > 0 && <CollapsedBadgeDot />}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="right"
        align="start"
        sideOffset={18}
        className="w-64 rounded-2xl border-sidebar-border bg-popover p-2 shadow-2xl"
      >
        <div className="flex items-center gap-2 px-2 pb-2 pt-1">
          <item.icon className="h-4 w-4 text-primary" strokeWidth={2.2} />
          <p className="truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {item.title}
          </p>
        </div>
        <div className="flex flex-col gap-0.5">
          {childItems.map((child) => {
            const isChildActive = isRouteWithin(location.pathname, child.url);
            const count = badges[child.url] ?? 0;
            return (
              <NavLink
                key={child.title}
                to={child.url}
                onClick={() => {
                  setOpen(false);
                  onNavigate?.();
                }}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
                  isChildActive
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                )}
              >
                <child.icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isChildActive ? "text-primary" : "text-muted-foreground/70",
                  )}
                />
                <span className="truncate">{child.title}</span>
                {count > 0 && (
                  <span className="ml-auto flex items-center">
                    <NavBadge count={count} />
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function SidebarParentItem({
  item,
  childItems,
  badges,
  childBadgeCount,
  isActive,
  isExpanded,
  onToggle,
  onNavigate,
}: {
  item: NavItem;
  childItems: NavItem[];
  badges: Record<string, number>;
  childBadgeCount: number;
  isActive: boolean;
  isExpanded: boolean;
  onToggle: (title: string) => void;
  onNavigate?: () => void;
}) {
  return (
    <div>
      <button
        type="button"
        onClick={() => onToggle(item.title)}
        aria-expanded={isExpanded}
        className={cn(rowBaseClass, rowStateClass(isActive))}
      >
        <item.icon
          className={iconStateClass(isActive)}
          strokeWidth={isActive ? 2.2 : 1.9}
        />
        <span className="flex-1 truncate text-left">{item.title}</span>
        {!isExpanded && childBadgeCount > 0 && (
          <NavBadge count={childBadgeCount} />
        )}
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 transition-transform duration-300 ease-out",
            isExpanded
              ? "rotate-180 text-primary"
              : "text-muted-foreground/60 group-hover:text-sidebar-accent-foreground",
          )}
        />
      </button>

      {/* Animated collapsible children */}
      <div
        aria-hidden={!isExpanded}
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none",
          isExpanded
            ? "grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div
          className={cn(
            "overflow-hidden",
            !isExpanded && "invisible",
          )}
        >
          <div className="relative ml-[21px] mt-1 flex flex-col gap-0.5 border-l border-sidebar-border/80 pb-1 pl-3">
            {childItems.map((child) => (
              <SidebarChildItem
                key={child.title}
                child={child}
                badgeCount={badges[child.url] ?? 0}
                focusable={isExpanded}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function SidebarLeafItem({
  item,
  badgeCount,
  collapsed,
  isActive,
  onNavigate,
}: {
  item: NavItem;
  badgeCount: number;
  collapsed: boolean;
  isActive: boolean;
  onNavigate?: () => void;
}) {
  const link = (
    <NavLink
      to={item.url}
      onClick={onNavigate}
      aria-label={collapsed ? item.title : undefined}
      className={cn(
        rowBaseClass,
        rowStateClass(isActive),
        collapsed && "justify-center px-0 py-2.5",
      )}
    >
      {collapsed ? (
        <span className="relative flex items-center justify-center">
          <item.icon
            className={iconStateClass(isActive)}
            strokeWidth={isActive ? 2.2 : 1.9}
          />
          {badgeCount > 0 && <CollapsedBadgeDot />}
        </span>
      ) : (
        <>
          <item.icon
            className={iconStateClass(isActive)}
            strokeWidth={isActive ? 2.2 : 1.9}
          />
          <span className="flex-1 truncate">{item.title}</span>
          {badgeCount > 0 ? (
            <NavBadge count={badgeCount} />
          ) : isActive ? (
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary shadow-[0_0_8px_hsl(var(--primary))]" />
          ) : null}
        </>
      )}
    </NavLink>
  );

  if (!collapsed) return link;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <CollapsedTooltipContent label={item.title} count={badgeCount} />
    </Tooltip>
  );
}

// Placeholder mark for the developer credit. Swap the inner icon for the
// official BeliveCode logo image when it is available, e.g.
// <img src="/belivecode-logo.svg" alt="" className="h-full w-full object-contain" />.
function BeliveCodeLogo({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex items-center justify-center rounded-md bg-gradient-to-br from-sky-500 via-indigo-500 to-fuchsia-500 text-white shadow-sm shadow-indigo-500/30 ring-1 ring-inset ring-white/20",
        className,
      )}
    >
      <Code2 className="h-[65%] w-[65%]" strokeWidth={2.4} />
    </span>
  );
}

function SidebarUserFooter({
  account,
  collapsed,
  onLogout,
}: {
  account: Account | null;
  collapsed: boolean;
  onLogout: () => void;
}) {
  const initials = getInitials(account);
  const fullName = account
    ? `${account.firstname} ${account.lastname}`.trim()
    : "Non connecté";
  const role = account?.role?.name ?? "Aucun rôle";

  if (collapsed) {
    return (
      <div className="flex shrink-0 flex-col items-center gap-2 border-t border-sidebar-border/80 py-3">
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex h-10 w-10 cursor-default items-center justify-center rounded-xl bg-gradient-to-br from-primary/25 to-primary/5 text-xs font-bold text-primary ring-1 ring-inset ring-primary/30">
              {initials}
            </div>
          </TooltipTrigger>
          <TooltipContent
            side="right"
            sideOffset={12}
            className="rounded-lg border-sidebar-border bg-popover px-2.5 py-1.5 text-xs shadow-xl"
          >
            <div>
              <p className="font-semibold text-popover-foreground">{fullName}</p>
              <p className="text-[11px] text-muted-foreground">{role}</p>
            </div>
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onLogout}
              aria-label="Se déconnecter"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground/80 outline-none transition-all hover:bg-red-500/10 hover:text-red-500 focus-visible:ring-2 focus-visible:ring-red-500/40 active:scale-95"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent
            side="right"
            sideOffset={12}
            className="rounded-lg border-sidebar-border bg-popover px-2.5 py-1.5 text-xs font-medium shadow-xl"
          >
            Se déconnecter
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <div
              aria-label="Développé par BeliveCode"
              className="flex h-11 w-11 cursor-default items-center justify-center rounded-xl border border-sidebar-border/70 bg-secondary/40 transition-colors hover:border-primary/25 hover:bg-secondary/60"
            >
              <BeliveCodeLogo className="h-7 w-7" />
            </div>
          </TooltipTrigger>
          <TooltipContent
            side="right"
            sideOffset={12}
            className="rounded-lg border-sidebar-border bg-popover px-2.5 py-1.5 text-xs shadow-xl"
          >
            <span className="font-medium text-muted-foreground">
              Développé par{" "}
            </span>
            <span className="font-semibold text-popover-foreground">
              BeliveCode
            </span>
          </TooltipContent>
        </Tooltip>
      </div>
    );
  }

  return (
    <div className="shrink-0 border-t border-sidebar-border/80 p-3">
      <div className="flex items-center gap-3 rounded-2xl border border-sidebar-border/70 bg-secondary/40 p-2.5 transition-colors duration-200 hover:border-primary/25 hover:bg-secondary/60">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-emerald-600 text-[11px] font-bold text-primary-foreground shadow-sm shadow-primary/25">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold leading-tight text-foreground">
            {fullName}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {role}
          </p>
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onLogout}
              aria-label="Se déconnecter"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground/70 outline-none transition-all hover:bg-red-500/10 hover:text-red-500 focus-visible:ring-2 focus-visible:ring-red-500/40 active:scale-95"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent
            side="top"
            sideOffset={8}
            className="rounded-lg border-sidebar-border bg-popover px-2.5 py-1.5 text-xs font-medium shadow-xl"
          >
            Se déconnecter
          </TooltipContent>
        </Tooltip>
      </div>
      <div className="mt-2.5 flex items-center justify-center gap-2 rounded-xl border border-sidebar-border/60 bg-secondary/25 px-3 py-2.5 transition-colors duration-200 hover:border-indigo-400/30 hover:bg-secondary/45">
        <BeliveCodeLogo className="h-6 w-6 shrink-0" />
        <span className="truncate text-[12px] font-medium text-muted-foreground">
          Développé par
        </span>
        <span className="bg-gradient-to-r from-sky-600 via-indigo-600 to-fuchsia-600 bg-clip-text text-[13px] font-bold tracking-tight text-transparent dark:from-sky-300 dark:via-indigo-300 dark:to-fuchsia-300">
          BeliveCode
        </span>
      </div>
    </div>
  );
}

function SidebarAiLink({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const location = useLocation();
  const isActive = isRouteWithin(location.pathname, "/ai-assistant");
  const link = (
    <NavLink
      to="/ai-assistant"
      onClick={onNavigate}
      aria-label="Demandez à SmartStock AI"
      className={cn(
        "group relative block rounded-2xl bg-gradient-to-br from-cyan-400/70 via-indigo-400/55 to-fuchsia-400/70 p-px transition-all duration-300",
        "shadow-[0_8px_22px_-14px_rgba(34,211,238,0.75)] hover:-translate-y-px hover:shadow-[0_12px_28px_-12px_rgba(124,58,237,0.55)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        isActive && "ring-1 ring-cyan-400/50",
        collapsed && "mx-auto w-fit",
      )}
    >
      <span
        className={cn(
          "relative flex overflow-hidden rounded-[15px] bg-sidebar transition-colors duration-300",
          collapsed
            ? "h-12 w-12 items-center justify-center"
            : "items-center gap-2.5 bg-gradient-to-r from-cyan-500/[0.13] via-indigo-500/[0.10] to-fuchsia-500/[0.13] p-2",
        )}
      >
        {/* Soft pulsing glow behind the mascot */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute animate-pulse rounded-full bg-cyan-400/25 blur-xl motion-reduce:animate-none",
            collapsed
              ? "inset-0 opacity-60"
              : "-left-5 top-1/2 h-16 w-16 -translate-y-1/2 opacity-70",
          )}
        />
        {/* Light sheen sweeping across on hover */}
        {!collapsed && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 transition-all duration-700 ease-out group-hover:left-[120%] group-hover:opacity-100"
          />
        )}

        <span className="relative z-10 flex shrink-0 items-center justify-center">
          <PrismMascot size="sm" />
        </span>

        {!collapsed && (
          <>
            <span className="relative z-10 min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="truncate bg-gradient-to-r from-cyan-600 via-indigo-600 to-fuchsia-600 bg-clip-text text-[11.5px] font-bold tracking-tight text-transparent dark:from-cyan-300 dark:via-indigo-300 dark:to-fuchsia-300">
                  Demandez à SmartStock AI
                </span>
                <Sparkles className="h-3 w-3 shrink-0 text-cyan-500 dark:text-cyan-300" />
              </span>
              <span className="mt-0.5 block truncate text-[10.5px] font-medium text-muted-foreground">
                Votre copilote IA en direct
              </span>
            </span>
            <ArrowUpRight className="relative z-10 h-4 w-4 shrink-0 text-cyan-600 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 dark:text-cyan-300" />
          </>
        )}
      </span>
    </NavLink>
  );

  if (!collapsed) return link;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <CollapsedTooltipContent label="Demandez à SmartStock AI" />
    </Tooltip>
  );
}

function SidebarNav({
  items,
  collapsed,
  expandedItem,
  onToggle,
  onNavigate,
}: {
  items: NavItem[];
  collapsed: boolean;
  expandedItem: string | null;
  onToggle: (title: string) => void;
  onNavigate?: () => void;
}) {
  const location = useLocation();
  const notifications = useNotificationStore((state) => state.notifications);
  const markTypesAsSeen = useNotificationStore((state) => state.markTypesAsSeen);
  const [query, setQuery] = useState("");
  // Groups the user manually collapsed while a search is active.
  const [collapsedSearchGroups, setCollapsedSearchGroups] = useState<
    Set<string>
  >(new Set());

  // Hide the search box and clear it when the sidebar collapses.
  useEffect(() => {
    if (collapsed) setQuery("");
  }, [collapsed]);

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

  const normalizedQuery = query.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;

  // Reset manual collapses whenever the search query changes.
  useEffect(() => {
    setCollapsedSearchGroups(new Set());
  }, [normalizedQuery]);

  const handleParentToggle = (title: string) => {
    if (isSearching) {
      setCollapsedSearchGroups((prev) => {
        const next = new Set(prev);
        if (next.has(title)) next.delete(title);
        else next.add(title);
        return next;
      });
      return;
    }
    onToggle(title);
  };

  const filteredItems = useMemo(() => {
    if (!isSearching) return items;
    return items
      .map((item) => {
        if (item.title.toLowerCase().includes(normalizedQuery)) return item;
        const matchingChildren = item.children?.filter((child) =>
          child.title.toLowerCase().includes(normalizedQuery),
        );
        if (matchingChildren && matchingChildren.length > 0) {
          return { ...item, children: matchingChildren };
        }
        return null;
      })
      .filter((item): item is NavItem => item !== null);
  }, [items, normalizedQuery, isSearching]);

  const visibleSections = useMemo(
    () =>
      NAV_SECTIONS.map((section) => ({
        ...section,
        items: filteredItems.filter((item) => item.section === section.id),
      })).filter((section) => section.items.length > 0),
    [filteredItems],
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Demandez à SmartStock AI — highlighted entry above the search bar */}
      <div className={cn("shrink-0", collapsed ? "px-3 pt-3" : "px-4 pt-4")}>
        <SidebarAiLink collapsed={collapsed} onNavigate={onNavigate} />
      </div>

      {/* Search */}
      {!collapsed && (
        <div className="shrink-0 px-4 pt-5">
          <div className="group relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/60 transition-colors group-focus-within:text-primary" />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setQuery("");
              }}
              placeholder="Rechercher…"
              aria-label="Rechercher dans la navigation"
              className="h-9 w-full rounded-xl border border-sidebar-border/80 bg-secondary/40 pl-9 pr-8 text-xs text-foreground outline-none transition-all duration-200 placeholder:text-muted-foreground/60 focus:border-primary/40 focus:bg-background focus:ring-2 focus:ring-primary/15"
            />
            {isSearching && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Effacer la recherche"
                className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Navigation list */}
      <nav
        aria-label="Navigation principale"
        className="flex-1 overflow-y-auto overscroll-contain px-3 py-3 [scrollbar-color:hsl(var(--sidebar-border))_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:border-0 [&::-webkit-scrollbar-thumb]:bg-sidebar-border [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar]:w-1.5"
      >
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary/60 text-muted-foreground">
              <Search className="h-4 w-4" />
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Aucun résultat pour
              <br />
              <span className="font-medium text-foreground">« {query.trim()} »</span>
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-1 text-[11px] font-medium text-primary transition-colors hover:text-primary/80"
            >
              Effacer la recherche
            </button>
          </div>
        ) : (
          visibleSections.map((section, sectionIndex) => (
            <Fragment key={section.id}>
              {sectionIndex > 0 &&
                (collapsed ? (
                  <div className="mx-auto my-2 h-px w-8 rounded-full bg-sidebar-border/70" />
                ) : null)}
              <div
                className={cn(
                  "flex flex-col gap-0.5",
                  sectionIndex > 0 && !collapsed && "mt-3",
                )}
              >
                {!collapsed && (
                  <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70">
                    {section.label}
                  </p>
                )}
                {section.items.map((item) => {
                  const childItems = item.children ?? [];
                  const hasChildren = childItems.length > 0;
                  const isActive =
                    isRouteWithin(location.pathname, item.url) ||
                    childItems.some((child) =>
                      isRouteWithin(location.pathname, child.url),
                    );
                  const childBadgeCount = childItems.reduce(
                    (sum, child) => sum + (badges[child.url] ?? 0),
                    0,
                  );
                  const isExpanded = isSearching
                    ? hasChildren && !collapsedSearchGroups.has(item.title)
                    : expandedItem === item.title;

                  if (hasChildren) {
                    return collapsed ? (
                      <CollapsedParentItem
                        key={item.title}
                        item={item}
                        childItems={childItems}
                        badges={badges}
                        isActive={isActive}
                        childBadgeCount={childBadgeCount}
                        onNavigate={onNavigate}
                      />
                    ) : (
                      <SidebarParentItem
                        key={item.title}
                        item={item}
                        childItems={childItems}
                        badges={badges}
                        childBadgeCount={childBadgeCount}
                        isActive={isActive}
                        isExpanded={isExpanded}
                        onToggle={handleParentToggle}
                        onNavigate={onNavigate}
                      />
                    );
                  }

                  return (
                    <SidebarLeafItem
                      key={item.title}
                      item={item}
                      badgeCount={badges[item.url] ?? 0}
                      collapsed={collapsed}
                      isActive={isActive}
                      onNavigate={onNavigate}
                    />
                  );
                })}
              </div>
            </Fragment>
          ))
        )}
      </nav>
    </div>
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
      aria-label={
        collapsed ? "Déplier la barre latérale" : "Replier la barre latérale"
      }
      title={collapsed ? "Déplier" : "Replier"}
      className="absolute -right-3 top-[86px] hidden h-6 w-6 items-center justify-center rounded-full border border-sidebar-border bg-sidebar text-muted-foreground shadow-md transition-all duration-200 hover:border-primary/40 hover:text-primary hover:shadow-lg active:scale-95 lg:flex"
    >
      {collapsed ? (
        <ChevronRight className="h-3.5 w-3.5" />
      ) : (
        <ChevronLeft className="h-3.5 w-3.5" />
      )}
    </button>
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
    const activeParent = visibleItems.find(
      (item) =>
        isRouteWithin(location.pathname, item.url) ||
        item.children?.some((child) =>
          isRouteWithin(location.pathname, child.url),
        ),
    );
    if (activeParent?.children) {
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
          className="fixed inset-0 z-30 animate-in bg-slate-950/50 backdrop-blur-sm duration-200 fade-in-0 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex h-screen w-72 flex-col border-r border-sidebar-border/80 bg-sidebar text-sidebar-foreground transition-[transform,width] duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] supports-[backdrop-filter]:bg-sidebar/95 supports-[backdrop-filter]:backdrop-blur-xl",
          mobileOpen
            ? "translate-x-0 shadow-2xl"
            : "-translate-x-full shadow-[4px_0_24px_-12px_rgba(0,0,0,0.12)] lg:translate-x-0",
          collapsed ? "lg:w-20" : "lg:w-72",
        )}
      >
        <SidebarLogo
          collapsed={effectiveCollapsed}
          onCloseMobile={onCloseMobile}
        />

        {/* Navigation */}
        <SidebarNav
          items={navItems}
          collapsed={effectiveCollapsed}
          expandedItem={expandedItem}
          onToggle={handleToggle}
          onNavigate={onCloseMobile}
        />

        {/* Collapse Button (Desktop) */}
        <SidebarCollapseButton
          collapsed={collapsed}
          onToggle={handleToggleCollapse}
        />

        {/* User footer */}
        <SidebarUserFooter
          account={account}
          collapsed={effectiveCollapsed}
          onLogout={handleLogout}
        />
      </aside>
    </>
  );
}
