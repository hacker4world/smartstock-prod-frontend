import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronDown,
  Filter,
  FilterX,
  Inbox,
  Loader2,
  MailOpen,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Search,
  Smartphone,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  InboxNotification,
  NotificationType,
} from "@/models/notification.model";
import { getNotificationTypeConfig } from "@/lib/notificationTypeConfig";
import { formatNotificationDate } from "@/lib/notificationDate";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import { useNotificationStore } from "@/store/notificationStore";
import { useMobileNotificationStore } from "@/store/mobileNotificationStore";
import { PermissionName } from "@/models/permissions.enum";

type TypeFilter = "all" | NotificationType;
type NotificationTab = "general" | "mobile";

export function NotificationsPage() {
  const accountId = useAuthStore((state) => state.account?.id ?? null);
  const permissions = useAuthStore((state) => state.permissions);
  const canAccessMobile =
    permissions?.some(
      (permission) => permission.name === PermissionName.ACCESS_MOBILE_APP,
    ) ?? false;

  const generalNotifications = useNotificationStore(
    (state) => state.allNotifications,
  );
  const generalIsLoadingAll = useNotificationStore(
    (state) => state.isLoadingAll,
  );
  const generalAllError = useNotificationStore((state) => state.allError);
  const hydrateAllForAccount = useNotificationStore(
    (state) => state.hydrateAllForAccount,
  );
  const refreshAllForAccount = useNotificationStore(
    (state) => state.refreshAllForAccount,
  );
  const markOneAsSeen = useNotificationStore((state) => state.markOneAsSeen);
  const markAllAsSeen = useNotificationStore((state) => state.markAllAsSeen);
  const clearAll = useNotificationStore((state) => state.clearAll);

  const mobileNotifications = useMobileNotificationStore(
    (state) => state.allMobileNotifications,
  );
  const mobileIsLoadingAll = useMobileNotificationStore(
    (state) => state.isLoading,
  );
  const mobileAllError = useMobileNotificationStore((state) => state.error);
  const hydrateMobileAllForAccount = useMobileNotificationStore(
    (state) => state.hydrateAllForAccount,
  );
  const refreshMobileAllForAccount = useMobileNotificationStore(
    (state) => state.refreshAllForAccount,
  );
  const markMobileOneAsSeen = useMobileNotificationStore(
    (state) => state.markOneAsSeen,
  );
  const markMobileAllAsSeen = useMobileNotificationStore(
    (state) => state.markAllAsSeen,
  );
  const clearMobileAll = useMobileNotificationStore((state) => state.clearAll);

  const [activeTab, setActiveTab] = useState<NotificationTab>("general");
  const isMobileTab = activeTab === "mobile" && canAccessMobile;
  const allNotifications = isMobileTab
    ? mobileNotifications
    : generalNotifications;
  const isLoadingAll = isMobileTab
    ? mobileIsLoadingAll
    : generalIsLoadingAll;
  const allError = isMobileTab ? mobileAllError : generalAllError;

  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const [clearError, setClearError] = useState<string | null>(null);

  useEffect(() => {
    if (accountId == null) return;
    if (isMobileTab) {
      if (canAccessMobile) {
        void hydrateMobileAllForAccount(accountId);
      }
    } else {
      void hydrateAllForAccount(accountId);
    }
  }, [
    accountId,
    isMobileTab,
    canAccessMobile,
    hydrateAllForAccount,
    hydrateMobileAllForAccount,
  ]);

  useEffect(() => {
    if (!canAccessMobile && activeTab === "mobile") {
      setActiveTab("general");
    }
  }, [canAccessMobile, activeTab]);

  const unseenCount = useMemo(
    () => allNotifications.filter((notification) => !notification.isSeen).length,
    [allNotifications],
  );

  const typeCounts = useMemo(() => {
    const counts = new Map<NotificationType, number>();
    for (const notification of allNotifications) {
      counts.set(notification.type, (counts.get(notification.type) ?? 0) + 1);
    }
    return counts;
  }, [allNotifications]);

  const typeOptions = useMemo(
    () =>
      Object.values(NotificationType).map((type) => ({
        value: type,
        label: getNotificationTypeConfig(type).label,
        count: typeCounts.get(type) ?? 0,
      })),
    [typeCounts],
  );

  const trimmedSearch = searchQuery.trim().toLowerCase();
  const isFiltered =
    typeFilter !== "all" ||
    trimmedSearch !== "" ||
    dateFrom !== "" ||
    dateTo !== "";

  const filteredNotifications = useMemo(() => {
    const fromTime = dateFrom
      ? new Date(`${dateFrom}T00:00:00`).getTime()
      : null;
    const toTime = dateTo
      ? new Date(`${dateTo}T23:59:59.999`).getTime()
      : null;

    return allNotifications.filter((notification) => {
      if (typeFilter !== "all" && notification.type !== typeFilter) {
        return false;
      }
      if (trimmedSearch) {
        const haystack = `${notification.message} ${
          getNotificationTypeConfig(notification.type).label
        }`.toLowerCase();
        if (!haystack.includes(trimmedSearch)) return false;
      }

      const notificationTime = new Date(notification.date).getTime();
      if (fromTime != null && notificationTime < fromTime) return false;
      if (toTime != null && notificationTime > toTime) return false;
      return true;
    });
  }, [
    allNotifications,
    typeFilter,
    trimmedSearch,
    dateFrom,
    dateTo,
  ]);

  const resetFilters = () => {
    setTypeFilter("all");
    setSearchQuery("");
    setDateFrom("");
    setDateTo("");
  };

  const handleRefresh = () => {
    if (accountId == null) return;
    if (isMobileTab) {
      void refreshMobileAllForAccount(accountId);
    } else {
      void refreshAllForAccount(accountId);
    }
  };

  const handleMarkAllAsSeen = async () => {
    if (isMarkingAll || unseenCount === 0) return;
    setIsMarkingAll(true);
    try {
      if (isMobileTab) {
        await markMobileAllAsSeen();
        toast.success(
          "Toutes les notifications mobiles sont marquées comme lues.",
        );
      } else {
        await markAllAsSeen();
        if (useNotificationStore.getState().notifications.length === 0) {
          toast.success("Toutes les notifications sont marquées comme lues.");
        }
      }
    } finally {
      setIsMarkingAll(false);
    }
  };

  const handleMarkOneAsSeen = (id: number) => {
    if (isMobileTab) {
      void markMobileOneAsSeen(id);
    } else {
      void markOneAsSeen(id);
    }
  };

  const handleConfirmClear = async () => {
    setClearError(null);
    try {
      if (isMobileTab) {
        await clearMobileAll();
        toast.success("Toutes les notifications mobiles ont été supprimées.");
      } else {
        await clearAll();
        toast.success("Toutes les notifications ont été supprimées.");
      }
      return true;
    } catch {
      setClearError(
        "Impossible de supprimer les notifications. Veuillez réessayer.",
      );
      return false;
    }
  };

  const activeFilterChips: { key: string; label: string; value: string; onRemove: () => void }[] =
    [];
  if (typeFilter !== "all") {
    activeFilterChips.push({
      key: "type",
      label: "Type",
      value: getNotificationTypeConfig(typeFilter).label,
      onRemove: () => setTypeFilter("all"),
    });
  }
  if (dateFrom) {
    activeFilterChips.push({
      key: "from",
      label: "Du",
      value: dateFrom,
      onRemove: () => setDateFrom(""),
    });
  }
  if (dateTo) {
    activeFilterChips.push({
      key: "to",
      label: "Au",
      value: dateTo,
      onRemove: () => setDateTo(""),
    });
  }
  if (trimmedSearch) {
    activeFilterChips.push({
      key: "search",
      label: "Recherche",
      value: `"${searchQuery.trim()}"`,
      onRemove: () => setSearchQuery(""),
    });
  }

  const hasNotifications = allNotifications.length > 0;
  const hasResults = filteredNotifications.length > 0;

  return (
    <DashboardLayout>
      {/* ── Page header ─────────────────────────────────── */}
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <Bell className="h-6 w-6" />
          </div>
          <div>
            <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Activité / Notifications
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Notifications
            </h1>
            <p className="mt-1 max-w-2xl text-muted-foreground">
              Suivez les alertes de stock, mouvements et demandes de votre
              compte.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            onClick={handleRefresh}
            variant="outline"
            disabled={isLoadingAll}
            className="h-10 gap-2 border-border shadow-sm"
          >
            <RefreshCw
              className={cn("h-4 w-4", isLoadingAll && "animate-spin")}
            />
            Actualiser
          </Button>
          <Button
            type="button"
            onClick={() => void handleMarkAllAsSeen()}
            disabled={unseenCount === 0 || isMarkingAll}
            className="h-10 gap-2 shadow-sm"
          >
            {isMarkingAll ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCheck className="h-4 w-4" />
            )}
            Tout marquer comme lu
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setClearError(null);
              setShowClearModal(true);
            }}
            disabled={!hasNotifications || isLoadingAll}
            className="h-10 gap-2 border-destructive/30 text-destructive shadow-sm hover:border-destructive hover:bg-destructive hover:text-destructive-foreground"
          >
            <Trash2 className="h-4 w-4" />
            Tout effacer
          </Button>
        </div>
      </div>

      {/* ── Notification scope tabs ─────────────────────── */}
      {canAccessMobile && (
        <div
          role="tablist"
          aria-label="Type de notifications"
          className="mb-6 inline-flex rounded-xl border border-border bg-card p-1 shadow-sm"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isMobileTab}
            onClick={() => setActiveTab("general")}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors",
              !isMobileTab
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Bell className="h-4 w-4" />
            Générales
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isMobileTab}
            onClick={() => setActiveTab("mobile")}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors",
              isMobileTab
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Smartphone className="h-4 w-4" />
            Notifications mobile
          </button>
        </div>
      )}

      {/* ── Search & filter toolbar ─────────────────────── */}
      <div className="mb-6 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div className="w-full xl:max-w-md xl:flex-1">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="notification-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Rechercher une notification..."
                aria-label="Rechercher une notification"
                disabled={isLoadingAll}
                className="h-10 border-input bg-background pl-9 pr-9 text-sm shadow-sm focus-visible:ring-1"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Effacer la recherche"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[190px]">
              <label
                htmlFor="notification-type-filter"
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
              >
                Type
              </label>
              <div className="relative">
                <select
                  id="notification-type-filter"
                  value={typeFilter}
                  onChange={(event) =>
                    setTypeFilter(event.target.value as TypeFilter)
                  }
                  disabled={isLoadingAll}
                  className="h-10 w-full appearance-none rounded-md border border-input bg-background pl-3 pr-9 text-sm text-foreground shadow-sm ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="all">Tous les types</option>
                  {typeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                      {option.count > 0 ? ` (${option.count})` : ""}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="w-[150px]">
              <label
                htmlFor="notification-date-from"
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
              >
                Du
              </label>
              <Input
                id="notification-date-from"
                type="date"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(event) => setDateFrom(event.target.value)}
                disabled={isLoadingAll}
                className="h-10 bg-background text-sm shadow-sm focus-visible:ring-1"
              />
            </div>

            <div className="w-[150px]">
              <label
                htmlFor="notification-date-to"
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
              >
                Au
              </label>
              <Input
                id="notification-date-to"
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(event) => setDateTo(event.target.value)}
                disabled={isLoadingAll}
                className="h-10 bg-background text-sm shadow-sm focus-visible:ring-1"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {allError && (
        <div className="mb-6">
          <StatusBanner
            variant="danger"
            title="Erreur"
            description={allError}
            className="relative mb-4"
          />
        </div>
      )}

      {/* Filtered List Indicator + Active filter chips */}
      {isFiltered && (
        <div className="mb-6 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-sm text-primary">
              <Filter className="h-4 w-4" />
              <span className="font-medium">Liste filtrée</span>
              <span className="text-foreground/70">
                — {filteredNotifications.length} notification
                {filteredNotifications.length !== 1 ? "s" : ""} trouvée
                {filteredNotifications.length !== 1 ? "s" : ""}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="h-8 gap-1.5 self-start text-xs text-primary hover:bg-primary/10 sm:self-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Réinitialiser les filtres
            </Button>
          </div>

          {activeFilterChips.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {activeFilterChips.map((chip) => (
                <span
                  key={chip.key}
                  className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-background py-1 pl-2.5 pr-1 text-xs font-medium text-foreground shadow-sm"
                >
                  <span className="text-muted-foreground">{chip.label} :</span>
                  {chip.value}
                  <button
                    type="button"
                    onClick={chip.onRemove}
                    aria-label={`Retirer le filtre ${chip.label}`}
                    className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Notifications Table ─────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        {isLoadingAll && allNotifications.length > 0 && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/60 backdrop-blur-[1px]">
            <div className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-muted-foreground shadow-sm">
              <Loader2 className="h-4 w-4 animate-spin" />
              Mise à jour...
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full caption-bottom text-sm">
            <thead className="[&_tr]:border-b">
              <tr className="border-b border-border/50 bg-muted/30 transition-colors hover:bg-muted/40">
                <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4 text-primary" />
                    <span className="text-xs uppercase tracking-wider">
                      Type
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Message
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Date
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Statut
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                  <span className="text-xs uppercase tracking-wider">
                    Actions
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="[&_tr:last-child]:border-0">
              {isLoadingAll && !hasNotifications ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        Chargement des notifications...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : allError && !hasNotifications ? (
                <tr>
                  <td colSpan={5} className="px-6 py-14 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                        <FilterX className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-medium text-foreground">
                        Erreur de chargement
                      </p>
                      <p className="max-w-sm text-xs text-muted-foreground">
                        {allError}
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleRefresh}
                        className="mt-2 gap-2"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Réessayer
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : !hasNotifications ? (
                <tr>
                  <td colSpan={5} className="px-6 py-14 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <Inbox className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-medium text-foreground">
                        Aucune notification
                      </p>
                      <p className="max-w-sm text-xs text-muted-foreground">
                        Vous êtes à jour ! Les nouvelles alertes et activités de
                        votre compte apparaîtront ici.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : !hasResults ? (
                <tr>
                  <td colSpan={5} className="px-6 py-14 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <FilterX className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-medium text-foreground">
                        Aucune notification trouvée
                      </p>
                      <p className="max-w-sm text-xs text-muted-foreground">
                        Aucune notification ne correspond à votre recherche ou à
                        vos filtres actuels.
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={resetFilters}
                        className="mt-2 gap-2"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Effacer les filtres
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredNotifications.map((notification: InboxNotification) => {
                  const config = getNotificationTypeConfig(notification.type);
                  const Icon = config.icon;

                  return (
                    <tr
                      key={notification.id}
                      className={cn(
                        "border-b border-border/50 transition-colors hover:bg-muted/50",
                        !notification.isSeen && "bg-primary/[0.03]",
                      )}
                    >
                      <td className="px-6 py-4 align-middle">
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1 ring-current/10",
                              config.bg,
                              config.color,
                            )}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <span
                            className={cn(
                              "inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                              config.bg,
                              config.color,
                            )}
                          >
                            {config.label}
                          </span>
                        </div>
                      </td>

                      <td className="max-w-md px-6 py-4 align-middle">
                        <p
                          className={cn(
                            "break-words text-sm leading-relaxed",
                            notification.isSeen
                              ? "text-muted-foreground"
                              : "font-medium text-foreground",
                          )}
                        >
                          {notification.message}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-6 py-4 align-middle">
                        <div className="flex items-center gap-2 text-sm text-foreground/80">
                          <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                          {formatNotificationDate(notification.date)}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-6 py-4 align-middle">
                        {!notification.isSeen ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                            <span
                              className="h-1.5 w-1.5 rounded-full bg-primary"
                              aria-hidden="true"
                            />
                            Non lue
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                            <MailOpen className="h-3 w-3" />
                            Lue
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 text-right align-middle">
                        {!notification.isSeen ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              handleMarkOneAsSeen(notification.id)
                            }
                            aria-label="Marquer comme lue"
                            title="Marquer comme lue"
                            className="h-8 w-8 p-0 text-muted-foreground hover:bg-primary/10 hover:text-primary"
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground/60">
                            —
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {hasResults && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-6 py-3 text-xs text-muted-foreground">
            <span>
              {filteredNotifications.length} notification
              {filteredNotifications.length !== 1 ? "s" : ""} affichée
              {filteredNotifications.length !== 1 ? "s" : ""}
              {isFiltered ? ` sur ${allNotifications.length}` : ""}
            </span>
            <span>
              {unseenCount} non lue{unseenCount !== 1 ? "s" : ""}
            </span>
          </div>
        )}
      </div>

      <ConfirmDeleteModal
        open={showClearModal}
        onOpenChange={(open) => {
          if (!open) setClearError(null);
          setShowClearModal(open);
        }}
        onConfirm={handleConfirmClear}
        title={
          isMobileTab
            ? "Effacer toutes les notifications mobiles"
            : "Effacer toutes les notifications"
        }
        description={
          isMobileTab
            ? "Voulez-vous vraiment supprimer toutes vos notifications mobiles ? Cette action est irréversible."
            : "Voulez-vous vraiment supprimer toutes vos notifications ? Cette action est irréversible."
        }
        confirmLabel="Tout effacer"
        error={clearError}
      />
    </DashboardLayout>
  );
}
