// src/pages/ConstructionSiteHistory.tsx
import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NotFound } from "@/pages/NotFound";
import { isNotFoundError, isValidId } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  HardHat,
  Layers,
  Truck,
  Loader2,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  LogIn,
  LogOut,
  Clock,
  MapPin,
  CalendarPlus,
  ListChecks,
  Plus,
  Package,
  IdCard,
  List,
  CheckCircle2,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SiteStatusBadge } from "@/lib/site-status";
import {
  format,
  parseISO,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isToday,
} from "date-fns";
import { fr } from "date-fns/locale";
import {
  getSiteExports,
  getSiteReturns,
  getSiteRequests,
  getAllTasks,
  updateTaskStatus,
  deleteTask,
} from "@/services/construction-site.service";
import { fetchSiteCalendar } from "@/services/calendar.service";
import {
  getConstructionSite,
  updateConstructionSite,
} from "@/services/construction-site.service";
import { useAuthStore } from "@/store/authStore";
import { useConstructionSiteStore } from "@/store/constructionSiteStore";
import { PermissionName } from "@/models/permissions.enum";
import { toast } from "sonner";
import axios from "axios";
import { CreateTaskModal } from "@/components/modals/sites/CreateTaskModal";
import { EditTaskNameModal } from "@/components/modals/sites/EditTaskNameModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { ConfirmActionModal } from "@/components/reusables/ConfirmActionModal";
import { TasksTable } from "@/components/dashboard/TasksTable";
import { SiteInformationsTab } from "@/components/sites/SiteInformationsTab";
import {
  formatSiteManagers,
  mapToSiteModel,
  type SiteModel,
} from "@/models/Site.model";
import type { Task, TaskStatus } from "@/models/Task.model";

// ── Calendar types & helpers ───────────────────────
type EventType = "export" | "request" | "retour";

interface CalendarEvent {
  id: string;
  title: string;
  date: Date;
  type: EventType;
}

function mapApiDataToEvents(data: {
  exports: any[];
  requests: any[];
  returns: any[];
}): CalendarEvent[] {
  const events: CalendarEvent[] = [];

  data.exports?.forEach((exp) => {
    events.push({
      id: `export-${exp.id}`,
      title: `Export #${exp.id}`,
      date: parseISO(exp.date),
      type: "export",
    });
  });
  data.requests?.forEach((req) => {
    events.push({
      id: `request-${req.id}`,
      title: `Demande #${req.id}`,
      date: parseISO(req.date),
      type: "request",
    });
  });
  data.returns?.forEach((ret) => {
    events.push({
      id: `retour-${ret.id}`,
      title: `Retour #${ret.id}`,
      date: parseISO(ret.date),
      type: "retour",
    });
  });

  return events;
}

const EventBadge = ({ type, title }: { type: EventType; title: string }) => {
  const styles = {
    export:
      "bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800",
    request:
      "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-800",
    retour:
      "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800",
  };
  const icons = {
    export: <LogOut className="h-2.5 w-2.5 mr-1" />,
    request: <Clock className="h-2.5 w-2.5 mr-1" />,
    retour: <MapPin className="h-2.5 w-2.5 mr-1" />,
  };
  return (
    <div
      className={cn(
        "flex items-center text-[10px] font-medium px-1.5 py-0.5 rounded border truncate w-full mb-1",
        styles[type],
      )}
    >
      {icons[type]}
      {title}
    </div>
  );
};

// ── Main component ──────────────────────────────────
type TabValue = "sorties" | "demandes" | "retours" | "tasks" | "calendar";
type OuterTabValue = "historique" | "informations";

export function ConstructionSiteHistory() {
  const { id } = useParams<{ id: string }>();
  const siteId = Number(id);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // ── Outer tab (history vs. site informations) ────
  const outerTab: OuterTabValue = useMemo(() => {
    return searchParams.get("tab") === "informations"
      ? "informations"
      : "historique";
  }, [searchParams]);

  const handleOuterTabChange = (value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === "informations") {
      next.set("tab", "informations");
    } else {
      next.delete("tab");
    }
    setSearchParams(next, { replace: true });
  };

  // ── Site (for the informations tab & the header) ──
  const [site, setSite] = useState<SiteModel | null>(null);
  const [siteLoading, setSiteLoading] = useState(false);
  const [siteNotFound, setSiteNotFound] = useState(false);
  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [completeError, setCompleteError] = useState<string | null>(null);

  const fetchSite = useCallback(async () => {
    if (!isValidId(siteId)) {
      setSiteNotFound(true);
      setSiteLoading(false);
      return;
    }
    setSiteNotFound(false);
    setSiteLoading(true);
    try {
      const response = await getConstructionSite(siteId);
      setSite(mapToSiteModel(response.data));
    } catch (err: unknown) {
      if (isNotFoundError(err)) {
        setSiteNotFound(true);
        return;
      }
      toast.error("Erreur lors du chargement du chantier", {
        description: err instanceof Error ? err.message : "Erreur inconnue",
      });
    } finally {
      setSiteLoading(false);
    }
  }, [siteId]);

  useEffect(() => {
    fetchSite();
  }, [fetchSite]);

  // ── Site & Task permissions ──────────────────────
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canUpdateSite = permissionSet.has(
    PermissionName.UPDATE_CONSTRUCTION_SITE,
  );
  const canViewTask = permissionSet.has(PermissionName.VIEW_TASK);
  const canCreateTask = permissionSet.has(PermissionName.CREATE_TASK);
  const canUpdateTask = permissionSet.has(PermissionName.UPDATE_TASK);
  const canUpdateTaskStatus = permissionSet.has(
    PermissionName.UPDATE_TASK_STATUS,
  );
  const canDeleteTask = permissionSet.has(PermissionName.DELETE_TASK);

  const [activeTab, setActiveTab] = useState<TabValue>("sorties");

  // ── Table states ─────────────────────────────────
  const [exports, setExports] = useState<any[]>([]);
  const [exportsTotal, setExportsTotal] = useState(0);
  const [exportsLoading, setExportsLoading] = useState(false);
  const [exportsPage, setExportsPage] = useState(1);
  const exportsPageSize = 10;

  const [requests, setRequests] = useState<any[]>([]);
  const [requestsTotal, setRequestsTotal] = useState(0);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestsPage, setRequestsPage] = useState(1);
  const requestsPageSize = 10;

  const [returns, setReturns] = useState<any[]>([]);
  const [returnsTotal, setReturnsTotal] = useState(0);
  const [returnsLoading, setReturnsLoading] = useState(false);
  const [returnsPage, setReturnsPage] = useState(1);
  const returnsPageSize = 10;

  // ── Tasks state ──────────────────────────────────
  const [tasks, setTasks] = useState<Task[]>([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [deleteTaskId, setDeleteTaskId] = useState<number | null>(null);
  const [statusUpdatingIds, setStatusUpdatingIds] = useState<Set<number>>(
    new Set(),
  );

  // ── Calendar state ──────────────────────────────
  const [calendarCurrentDate, setCalendarCurrentDate] = useState(new Date());
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarError, setCalendarError] = useState<string | null>(null);

  // ── Fetch functions ──────────────────────────────
  const fetchExports = async (page: number) => {
    if (!isValidId(siteId)) return;
    setExportsLoading(true);
    try {
      const response = await getSiteExports(siteId, page, exportsPageSize);
      setExports(response.data.items);
      setExportsTotal(response.data.total);
    } catch (err: any) {
      if (isNotFoundError(err)) return;
      toast.error("Erreur lors du chargement des sorties", {
        description: err?.message,
      });
    } finally {
      setExportsLoading(false);
    }
  };

  const fetchRequests = async (page: number) => {
    if (!isValidId(siteId)) return;
    setRequestsLoading(true);
    try {
      const response = await getSiteRequests(siteId, page, requestsPageSize);
      setRequests(response.data.items);
      setRequestsTotal(response.data.total);
    } catch (err: any) {
      if (isNotFoundError(err)) return;
      toast.error("Erreur lors du chargement des demandes", {
        description: err?.message,
      });
    } finally {
      setRequestsLoading(false);
    }
  };

  const fetchReturns = async (page: number) => {
    if (!isValidId(siteId)) return;
    setReturnsLoading(true);
    try {
      const response = await getSiteReturns(siteId, page, returnsPageSize);
      setReturns(response.data.items);
      setReturnsTotal(response.data.total);
    } catch (err: any) {
      if (isNotFoundError(err)) return;
      toast.error("Erreur lors du chargement des retours", {
        description: err?.message,
      });
    } finally {
      setReturnsLoading(false);
    }
  };

  const fetchTasks = async () => {
    if (!isValidId(siteId)) return;
    setTasksLoading(true);
    try {
      const response = await getAllTasks();
      // Filter to only tasks belonging to this site (no pagination on backend)
      setTasks(response.data.filter((t) => t.constructionSiteId === siteId));
    } catch (err: any) {
      toast.error("Erreur lors du chargement des tâches", {
        description: err?.message,
      });
    } finally {
      setTasksLoading(false);
    }
  };

  const handleUpdateTaskStatus = async (taskId: number, status: TaskStatus) => {
    setStatusUpdatingIds((prev) => new Set(prev).add(taskId));
    try {
      await updateTaskStatus(taskId, { status });
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, status } : t)),
      );
      toast("Statut de la tâche mis à jour");
    } catch (err: any) {
      toast.error("Erreur lors de la mise à jour du statut", {
        description: err?.message,
      });
    } finally {
      setStatusUpdatingIds((prev) => {
        const next = new Set(prev);
        next.delete(taskId);
        return next;
      });
    }
  };

  const handleTaskRenamed = (updatedTask: Task) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === updatedTask.id ? updatedTask : t)),
    );
  };

  const handleDeleteTask = async () => {
    if (deleteTaskId === null) return;
    try {
      await deleteTask(deleteTaskId);
      setTasks((prev) => prev.filter((t) => t.id !== deleteTaskId));
      toast("Tâche supprimée");
    } catch (err: any) {
      toast.error("Erreur lors de la suppression de la tâche", {
        description: err?.message,
      });
    } finally {
      setDeleteTaskId(null);
    }
  };

  const fetchCalendarEvents = useCallback(async () => {
    if (!isValidId(siteId)) return;
    const month = calendarCurrentDate.getMonth() + 1;
    const year = calendarCurrentDate.getFullYear();

    setCalendarLoading(true);
    setCalendarError(null);
    try {
      const response = await fetchSiteCalendar({
        month,
        year,
        constructionSiteId: siteId,
      });
      const mapped = mapApiDataToEvents(response.data);
      setCalendarEvents(mapped);
    } catch (err: any) {
      if (isNotFoundError(err)) return;
      const msg = err?.message ?? "Erreur inconnue";
      setCalendarError(msg);
      toast.error("Impossible de charger le calendrier", { description: msg });
    } finally {
      setCalendarLoading(false);
    }
  }, [calendarCurrentDate, siteId]);

  // ── Effects ──────────────────────────────────────
  useEffect(() => {
    switch (activeTab) {
      case "sorties":
        fetchExports(exportsPage);
        break;
      case "demandes":
        fetchRequests(requestsPage);
        break;
      case "retours":
        fetchReturns(returnsPage);
        break;
      case "tasks":
        fetchTasks();
        break;
      case "calendar":
        fetchCalendarEvents();
        break;
    }
  }, [
    activeTab,
    exportsPage,
    requestsPage,
    returnsPage,
    siteId,
    fetchCalendarEvents,
  ]);

  const handleTabChange = (value: string) => {
    setActiveTab(value as TabValue);
    if (value === "sorties") setExportsPage(1);
    if (value === "demandes") setRequestsPage(1);
    if (value === "retours") setReturnsPage(1);
  };

  const totalExportPages = Math.ceil(exportsTotal / exportsPageSize);
  const totalRequestPages = Math.ceil(requestsTotal / requestsPageSize);
  const totalReturnPages = Math.ceil(returnsTotal / returnsPageSize);

  // ── Calendar helpers ─────────────────────────────
  const handlePrevMonth = () =>
    setCalendarCurrentDate(subMonths(calendarCurrentDate, 1));
  const handleNextMonth = () =>
    setCalendarCurrentDate(addMonths(calendarCurrentDate, 1));
  const handleToday = () => setCalendarCurrentDate(new Date());

  const calendarDays = useMemo(() => {
    const firstDay = startOfMonth(calendarCurrentDate);
    const lastDay = endOfMonth(calendarCurrentDate);
    const daysInMonth = eachDayOfInterval({ start: firstDay, end: lastDay });
    const startDayOfWeek = firstDay.getDay();
    const paddingDays = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;
    const paddedDays = Array.from({ length: paddingDays }).map((_, i) => {
      const d = new Date(firstDay);
      d.setDate(d.getDate() - (paddingDays - i));
      return { date: d, isCurrentMonth: false };
    });
    const monthDays = daysInMonth.map((d) => ({
      date: d,
      isCurrentMonth: true,
    }));
    return [...paddedDays, ...monthDays];
  }, [calendarCurrentDate]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    calendarEvents.forEach((event) => {
      const key = format(event.date, "yyyy-MM-dd");
      if (!map[key]) map[key] = [];
      map[key].push(event);
    });
    return map;
  }, [calendarEvents]);

  const weekDays = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

  const handleCompleteSite = async () => {
    if (!site) return false;
    setCompleteError(null);
    try {
      const response = await updateConstructionSite(site.id, {
        status: "completed",
      });
      const updatedSite = mapToSiteModel(response.data);
      setSite(updatedSite);
      useConstructionSiteStore.getState().updateSite(site.id, updatedSite);
      toast.success("Chantier marqué comme terminé");
      return true;
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const apiMessage = (err.response?.data as { message?: string })
          ?.message;
        setCompleteError(
          apiMessage || "Erreur lors de la mise à jour du chantier",
        );
      } else {
        setCompleteError("Erreur lors de la mise à jour du chantier");
      }
      return false;
    }
  };

  const tabTriggerClass =
    "gap-2 rounded-lg py-2 text-xs font-medium data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm sm:text-sm";

  if (siteNotFound) {
    return <NotFound />;
  }

  return (
    <DashboardLayout>
      {/* ── Back button ─────────────────────────────────── */}
      <div className="mb-6 flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => navigate("/sites")}
          className="-ml-3 gap-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux chantiers
        </Button>
      </div>

      {/* ── Header ──────────────────────────────────────── */}
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <HardHat className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <p className="mb-0.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Chantiers / Détails du chantier
            </p>
            <h1 className="truncate text-3xl font-bold tracking-tight text-foreground">
              {site ? site.name : "Historique du chantier"}
            </h1>
            <p className="mt-1 text-muted-foreground">
              Mouvements du chantier{" "}
              <span className="font-medium text-foreground">#{siteId}</span>
              {site?.managers?.length
                ? ` · ${site.managers.length > 1 ? "Responsables" : "Responsable"} : ${formatSiteManagers(site.managers)}`
                : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:flex-col lg:items-end">
          <div className="flex flex-wrap items-center gap-2">
            {site && <SiteStatusBadge status={site.status ?? "not_started"} />}
            {site?.address?.trim() && (
              <span className="inline-flex max-w-[260px] items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-sm">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span className="truncate">{site.address}</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {canUpdateSite && site && site.status !== "completed" && (
              <Button
                variant="default"
                className="h-10 gap-2 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                onClick={() => {
                  setCompleteError(null);
                  setCompleteModalOpen(true);
                }}
              >
                <CheckCircle2 className="h-4 w-4" />
                Marquer comme terminé
              </Button>
            )}
            <Button
              variant="outline"
              className="h-10 gap-2 border-border shadow-sm"
            >
              <ArrowDown className="h-4 w-4" />
              Exporter historique
            </Button>
          </div>
        </div>
      </div>

      {/* ── Stat Cards ──────────────────────────────────── */}
      <div className="mb-6 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-border/70 bg-background p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <Truck className="h-3.5 w-3.5" />
              Sorties
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
              {exportsTotal}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Sorties enregistrées pour ce chantier
            </p>
          </div>
          <div className="rounded-xl border border-border/70 bg-background p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <Layers className="h-3.5 w-3.5" />
              Demandes
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
              {requestsTotal}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Demandes adressées à ce chantier
            </p>
          </div>
          <div className="rounded-xl border border-border/70 bg-background p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <AlertCircle className="h-3.5 w-3.5" />
              Retours
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
              {returnsTotal}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Retours enregistrés pour ce chantier
            </p>
          </div>
        </div>
      </div>

      {/* Outer Tabs: history / informations */}
      <Tabs
        value={outerTab}
        onValueChange={handleOuterTabChange}
        className="w-full"
      >
        <TabsList className="grid h-auto w-full max-w-lg grid-cols-2 gap-1 rounded-xl bg-muted/70 p-1">
          <TabsTrigger value="historique" className={tabTriggerClass}>
            <List className="h-4 w-4" /> Historique
          </TabsTrigger>
          <TabsTrigger value="informations" className={tabTriggerClass}>
            <IdCard className="h-4 w-4" /> Informations du chantier
          </TabsTrigger>
        </TabsList>

        <TabsContent value="historique" className="mt-6 space-y-4 focus-visible:outline-none">
      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="w-full"
      >
        <TabsList
          className={cn(
            "grid h-auto w-full gap-1 rounded-xl bg-muted/70 p-1",
            canViewTask ? "grid-cols-5" : "grid-cols-4",
          )}
        >
          <TabsTrigger value="sorties" className={tabTriggerClass}>
            <Truck className="h-4 w-4" /> Sorties
          </TabsTrigger>
          <TabsTrigger value="demandes" className={tabTriggerClass}>
            <Layers className="h-4 w-4" /> Demandes
          </TabsTrigger>
          <TabsTrigger value="retours" className={tabTriggerClass}>
            <AlertCircle className="h-4 w-4" /> Retours
          </TabsTrigger>
          {canViewTask && (
            <TabsTrigger value="tasks" className={tabTriggerClass}>
              <ListChecks className="h-4 w-4" /> Tâches
            </TabsTrigger>
          )}
          <TabsTrigger value="calendar" className={tabTriggerClass}>
            <CalendarIcon className="h-4 w-4" /> Calendrier
          </TabsTrigger>
        </TabsList>

        {/* Sorties Tab */}
        <TabsContent value="sorties" className="mt-6">
          {exportsLoading ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card py-14 shadow-sm">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Chargement des sorties...
              </p>
            </div>
          ) : exports.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card py-14 text-center shadow-sm">
              <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Truck className="h-6 w-6" />
              </div>
              <p className="text-sm font-medium text-foreground">
                Aucune sortie trouvée pour ce chantier
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Les sorties enregistrées pour ce chantier apparaîtront ici.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full caption-bottom text-sm">
                    <thead className="[&_tr]:border-b">
                      <tr className="border-b border-border/50 bg-muted/30">
                        <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <Truck className="h-4 w-4 text-primary" />
                            <span className="text-xs uppercase tracking-wider">
                              N° Sortie
                            </span>
                          </div>
                        </th>
                        <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <CalendarIcon className="h-4 w-4 text-primary/70" />
                            <span className="text-xs uppercase tracking-wider">
                              Date
                            </span>
                          </div>
                        </th>
                        <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <Layers className="h-4 w-4 text-primary/70" />
                            <span className="text-xs uppercase tracking-wider">
                              Type
                            </span>
                          </div>
                        </th>
                        <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-primary/70" />
                            <span className="text-xs uppercase tracking-wider">
                              Magasinier
                            </span>
                          </div>
                        </th>
                        <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <Package className="h-4 w-4 text-primary/70" />
                            <span className="text-xs uppercase tracking-wider">
                              Produits
                            </span>
                          </div>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="[&_tr:last-child]:border-0">
                      {exports.map((exp) => {
                        const typeLabel =
                          exp.exportType === "to-construction-site"
                            ? "Chantier"
                            : exp.exportType === "to-warehouse"
                              ? "Dépôt"
                              : "Externe";
                        return (
                          <tr
                            key={exp.id}
                            className="border-b border-border/50 transition-colors hover:bg-muted/50"
                          >
                            <td className="px-6 py-4 align-middle font-medium text-foreground">
                              #{exp.id}
                            </td>
                            <td className="whitespace-nowrap px-6 py-4 align-middle text-foreground/80">
                              {format(parseISO(exp.date), "dd MMMM yyyy", {
                                locale: fr,
                              })}
                            </td>
                            <td className="px-6 py-4 align-middle">
                              <span className="inline-flex items-center rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-xs font-medium text-foreground/80">
                                {typeLabel}
                              </span>
                            </td>
                            <td className="px-6 py-4 align-middle text-foreground/80">
                              {exp.account
                                ? `${exp.account.firstname} ${exp.account.lastname}`
                                : "—"}
                            </td>
                            <td className="px-6 py-4 align-middle">
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-xs font-medium text-foreground/80">
                                <Package className="h-3 w-3 text-muted-foreground" />
                                {exp.exportItems?.length ?? 0} article(s)
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() => setExportsPage((p) => Math.max(1, p - 1))}
                      className={cn(
                        exportsPage === 1 && "pointer-events-none opacity-50",
                      )}
                    />
                  </PaginationItem>
                  {Array.from(
                    { length: totalExportPages },
                    (_, i) => i + 1,
                  ).map((page) => (
                    <PaginationItem key={page}>
                      <PaginationLink
                        onClick={() => setExportsPage(page)}
                        isActive={page === exportsPage}
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext
                      onClick={() =>
                        setExportsPage((p) => Math.min(totalExportPages, p + 1))
                      }
                      className={cn(
                        exportsPage === totalExportPages &&
                          "pointer-events-none opacity-50",
                      )}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </TabsContent>

        {/* Demandes Tab */}
        <TabsContent value="demandes" className="mt-6">
          {requestsLoading ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card py-14 shadow-sm">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Chargement des demandes...
              </p>
            </div>
          ) : requests.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card py-14 text-center shadow-sm">
              <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Layers className="h-6 w-6" />
              </div>
              <p className="text-sm font-medium text-foreground">
                Aucune demande trouvée pour ce chantier
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Les demandes adressées à ce chantier apparaîtront ici.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full caption-bottom text-sm">
                    <thead className="[&_tr]:border-b">
                      <tr className="border-b border-border/50 bg-muted/30">
                        <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <Layers className="h-4 w-4 text-primary" />
                            <span className="text-xs uppercase tracking-wider">
                              N° Demande
                            </span>
                          </div>
                        </th>
                        <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <CalendarIcon className="h-4 w-4 text-primary/70" />
                            <span className="text-xs uppercase tracking-wider">
                              Date
                            </span>
                          </div>
                        </th>
                        <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-primary/70" />
                            <span className="text-xs uppercase tracking-wider">
                              Demandeur
                            </span>
                          </div>
                        </th>
                        <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <Package className="h-4 w-4 text-primary/70" />
                            <span className="text-xs uppercase tracking-wider">
                              Produits
                            </span>
                          </div>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="[&_tr:last-child]:border-0">
                      {requests.map((req) => (
                        <tr
                          key={req.id}
                          className="border-b border-border/50 transition-colors hover:bg-muted/50"
                        >
                          <td className="px-6 py-4 align-middle font-medium text-foreground">
                            #{req.id}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 align-middle text-foreground/80">
                            {format(parseISO(req.date), "dd MMMM yyyy", {
                              locale: fr,
                            })}
                          </td>
                          <td className="px-6 py-4 align-middle text-foreground/80">
                            {req.account
                              ? `${req.account.firstname} ${req.account.lastname}`
                              : "—"}
                          </td>
                          <td className="px-6 py-4 align-middle">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-xs font-medium text-foreground/80">
                              <Package className="h-3 w-3 text-muted-foreground" />
                              {req.requestItems?.length ?? 0} article(s)
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() => setRequestsPage((p) => Math.max(1, p - 1))}
                      className={cn(
                        requestsPage === 1 && "pointer-events-none opacity-50",
                      )}
                    />
                  </PaginationItem>
                  {Array.from(
                    { length: totalRequestPages },
                    (_, i) => i + 1,
                  ).map((page) => (
                    <PaginationItem key={page}>
                      <PaginationLink
                        onClick={() => setRequestsPage(page)}
                        isActive={page === requestsPage}
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext
                      onClick={() =>
                        setRequestsPage((p) =>
                          Math.min(totalRequestPages, p + 1),
                        )
                      }
                      className={cn(
                        requestsPage === totalRequestPages &&
                          "pointer-events-none opacity-50",
                      )}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </TabsContent>

        {/* Retours Tab */}
        <TabsContent value="retours" className="mt-6">
          {returnsLoading ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card py-14 shadow-sm">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Chargement des retours...
              </p>
            </div>
          ) : returns.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card py-14 text-center shadow-sm">
              <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <AlertCircle className="h-6 w-6" />
              </div>
              <p className="text-sm font-medium text-foreground">
                Aucun retour trouvé pour ce chantier
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Les retours enregistrés pour ce chantier apparaîtront ici.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full caption-bottom text-sm">
                    <thead className="[&_tr]:border-b">
                      <tr className="border-b border-border/50 bg-muted/30">
                        <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <AlertCircle className="h-4 w-4 text-primary" />
                            <span className="text-xs uppercase tracking-wider">
                              N° Retour
                            </span>
                          </div>
                        </th>
                        <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <CalendarIcon className="h-4 w-4 text-primary/70" />
                            <span className="text-xs uppercase tracking-wider">
                              Date
                            </span>
                          </div>
                        </th>
                        <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-primary/70" />
                            <span className="text-xs uppercase tracking-wider">
                              Demandeur
                            </span>
                          </div>
                        </th>
                        <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <Truck className="h-4 w-4 text-primary/70" />
                            <span className="text-xs uppercase tracking-wider">
                              Chauffeur
                            </span>
                          </div>
                        </th>
                        <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <Package className="h-4 w-4 text-primary/70" />
                            <span className="text-xs uppercase tracking-wider">
                              Produits
                            </span>
                          </div>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="[&_tr:last-child]:border-0">
                      {returns.map((ret) => (
                        <tr
                          key={ret.id}
                          className="border-b border-border/50 transition-colors hover:bg-muted/50"
                        >
                          <td className="px-6 py-4 align-middle font-medium text-foreground">
                            #{ret.id}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 align-middle text-foreground/80">
                            {format(parseISO(ret.date), "dd MMMM yyyy", {
                              locale: fr,
                            })}
                          </td>
                          <td className="px-6 py-4 align-middle text-foreground/80">
                            {ret.account
                              ? `${ret.account.firstname} ${ret.account.lastname}`
                              : "—"}
                          </td>
                          <td className="px-6 py-4 align-middle text-foreground/80">
                            {ret.transporterName
                              ? `${ret.transporterName} (${ret.transporterMatricule})`
                              : "—"}
                          </td>
                          <td className="px-6 py-4 align-middle">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-xs font-medium text-foreground/80">
                              <Package className="h-3 w-3 text-muted-foreground" />
                              {ret.returnItems?.length ?? 0} article(s)
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() => setReturnsPage((p) => Math.max(1, p - 1))}
                      className={cn(
                        returnsPage === 1 && "pointer-events-none opacity-50",
                      )}
                    />
                  </PaginationItem>
                  {Array.from(
                    { length: totalReturnPages },
                    (_, i) => i + 1,
                  ).map((page) => (
                    <PaginationItem key={page}>
                      <PaginationLink
                        onClick={() => setReturnsPage(page)}
                        isActive={page === returnsPage}
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext
                      onClick={() =>
                        setReturnsPage((p) => Math.min(totalReturnPages, p + 1))
                      }
                      className={cn(
                        returnsPage === totalReturnPages &&
                          "pointer-events-none opacity-50",
                      )}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </TabsContent>

        {/* Tasks Tab */}
        <TabsContent value="tasks" className="mt-6 space-y-4">
          <TasksTable
            tasks={tasks}
            loading={tasksLoading}
            canUpdateTask={canUpdateTask && site?.status !== "completed"}
            canUpdateTaskStatus={
              canUpdateTaskStatus && site?.status !== "completed"
            }
            canDeleteTask={canDeleteTask && site?.status !== "completed"}
            canCreateTask={canCreateTask && site?.status !== "completed"}
            statusUpdatingIds={statusUpdatingIds}
            onUpdateStatus={handleUpdateTaskStatus}
            onEdit={(task) => {
              if (site?.status === "completed") return;
              setEditTask(task);
            }}
            onDelete={setDeleteTaskId}
            onCreate={() => {
              if (site?.status === "completed") return;
              setCreateTaskOpen(true);
            }}
          />

          <CreateTaskModal
            open={createTaskOpen && site?.status !== "completed"}
            onOpenChange={setCreateTaskOpen}
            constructionSiteId={siteId}
            onSuccess={fetchTasks}
          />

          <EditTaskNameModal
            open={editTask !== null && site?.status !== "completed"}
            onOpenChange={(open) => {
              if (!open) setEditTask(null);
            }}
            task={editTask}
            onSuccess={handleTaskRenamed}
          />

          <ConfirmDeleteModal
            open={deleteTaskId !== null && site?.status !== "completed"}
            onOpenChange={(open) => {
              if (!open) setDeleteTaskId(null);
            }}
            onConfirm={handleDeleteTask}
            title="Supprimer la tâche"
            description="Êtes-vous sûr de vouloir supprimer cette tâche ? Cette action est irréversible."
          />
        </TabsContent>

        {/* Calendar Tab */}
        <TabsContent value="calendar" className="mt-6">
          <div className="space-y-4">
            {/* Controls */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-1 shadow-sm">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handlePrevMonth}
                  className="h-8 w-8"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  onClick={handleToday}
                  className="h-8 px-3 font-medium text-sm"
                >
                  Aujourd'hui
                </Button>
                <h2 className="text-lg font-semibold w-32 text-center capitalize">
                  {format(calendarCurrentDate, "MMMM yyyy", { locale: fr })}
                </h2>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleNextMonth}
                  className="h-8 w-8"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
              {/* Legend */}
              <div className="hidden sm:flex gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-orange-500"></span>{" "}
                  Export
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-purple-500"></span>{" "}
                  Demande
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-500"></span>{" "}
                  Retour
                </span>
              </div>
            </div>

            {/* Loading / Error */}
            {calendarLoading && (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            )}
            {calendarError && !calendarLoading && (
              <div className="bg-destructive/10 text-destructive text-sm px-4 py-2 rounded-lg border border-destructive/20">
                {calendarError}
              </div>
            )}

            {/* Calendar Grid */}
            {!calendarLoading && !calendarError && (
              <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                <div className="grid grid-cols-7 border-b border-border bg-muted/30">
                  {weekDays.map((day) => (
                    <div
                      key={day}
                      className="py-2 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider"
                    >
                      {day}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 auto-rows-fr bg-background">
                  {calendarDays.map((dayObj, idx) => {
                    const dateKey = format(dayObj.date, "yyyy-MM-dd");
                    const dayEvents = eventsByDate[dateKey] || [];
                    const isTodayDate = isToday(dayObj.date);
                    return (
                      <div
                        key={idx}
                        className={cn(
                          "group relative min-h-[100px] p-1 border-b border-r border-border/50 transition-colors hover:bg-muted/30 flex flex-col gap-0.5",
                          !dayObj.isCurrentMonth &&
                            "bg-muted/20 text-muted-foreground",
                          isTodayDate && "bg-blue-50/50 dark:bg-blue-950/10",
                        )}
                      >
                        <div
                          className={cn(
                            "flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium mb-0.5 ml-auto",
                            isTodayDate &&
                              "bg-primary text-primary-foreground shadow-sm",
                          )}
                        >
                          {format(dayObj.date, "d")}
                        </div>
                        <div className="flex-1 flex flex-col gap-0.5 overflow-hidden">
                          {dayEvents.slice(0, 3).map((event) => (
                            <EventBadge
                              key={event.id}
                              type={event.type}
                              title={event.title}
                            />
                          ))}
                          {dayEvents.length > 3 && (
                            <div className="text-[9px] text-muted-foreground font-medium pl-1">
                              +{dayEvents.length - 3} plus
                            </div>
                          )}
                        </div>
                        <div className="absolute inset-0 ring-2 ring-primary/20 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity rounded-lg" />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {!calendarLoading &&
              !calendarError &&
              calendarEvents.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  Aucun événement pour ce chantier ce mois-ci.
                </div>
              )}
          </div>
        </TabsContent>
      </Tabs>
        </TabsContent>

        {/* Informations Tab */}
        <TabsContent
          value="informations"
          className="mt-6 focus-visible:outline-none"
        >
          <SiteInformationsTab site={site} onSuccess={fetchSite} />
        </TabsContent>
      </Tabs>

      <ConfirmActionModal
        open={completeModalOpen}
        onOpenChange={(open) => {
          setCompleteModalOpen(open);
          if (!open) setCompleteError(null);
        }}
        onConfirm={handleCompleteSite}
        title="Marquer le chantier comme terminé"
        description="Êtes-vous sûr de vouloir marquer ce chantier comme terminé ? Cette action est permanente et irréversible."
        confirmLabel="Marquer comme terminé"
        error={completeError}
      />
    </DashboardLayout>
  );
}
