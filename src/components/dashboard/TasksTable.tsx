import { useMemo, useState } from "react";
import { format, parseISO, differenceInCalendarDays, isPast } from "date-fns";
import { fr } from "date-fns/locale";
import {
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CustomSelect } from "@/components/reusables/CustomSelect";
import type { Task, TaskStatus } from "@/models/Task.model";
import {
  TASK_STATUS_CHIP_STYLES,
  TASK_STATUS_DOT_STYLES,
  TASK_STATUS_LABELS,
  TASK_STATUS_OPTIONS,
} from "@/lib/task-status";

type SortKey = "name" | "deadline" | "createdAt" | "status";
type SortDirection = "asc" | "desc";

interface TasksTableProps {
  tasks: Task[];
  loading?: boolean;
  canUpdateTask?: boolean;
  canUpdateTaskStatus?: boolean;
  canDeleteTask?: boolean;
  canCreateTask?: boolean;
  statusUpdatingIds?: Set<number>;
  onUpdateStatus?: (taskId: number, status: TaskStatus) => void;
  onEdit?: (task: Task) => void;
  onDelete?: (taskId: number) => void;
  onCreate?: () => void;
}

const STATUS_ORDER: Record<TaskStatus, number> = {
  pending: 0,
  in_progress: 1,
  completed: 2,
};

export function TasksTable({
  tasks,
  loading = false,
  canUpdateTask = false,
  canUpdateTaskStatus = false,
  canDeleteTask = false,
  canCreateTask = false,
  statusUpdatingIds,
  onUpdateStatus,
  onEdit,
  onDelete,
  onCreate,
}: TasksTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "all">("all");
  const [sortKey, setSortKey] = useState<SortKey>("deadline");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  const counts = useMemo(() => {
    const today = new Date();
    return {
      all: tasks.length,
      pending: tasks.filter((t) => t.status === "pending").length,
      in_progress: tasks.filter((t) => t.status === "in_progress").length,
      completed: tasks.filter((t) => t.status === "completed").length,
      overdue: tasks.filter(
        (t) => t.status !== "completed" && isPast(parseISO(t.deadline)),
      ).length,
      // Used to know if the "today" reference is needed
      _today: today,
    };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = tasks.filter((task) => {
      const matchesQuery =
        !query ||
        task.name.toLowerCase().includes(query) ||
        (task.description ?? "").toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" || task.status === statusFilter;

      return matchesQuery && matchesStatus;
    });

    const sorted = [...filtered].sort((a, b) => {
      let comparison = 0;

      switch (sortKey) {
        case "name":
          comparison = a.name.localeCompare(b.name, "fr");
          break;
        case "deadline":
          comparison =
            parseISO(a.deadline).getTime() - parseISO(b.deadline).getTime();
          break;
        case "createdAt":
          comparison =
            parseISO(a.createdAt).getTime() - parseISO(b.createdAt).getTime();
          break;
        case "status":
          comparison =
            STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
            parseISO(a.deadline).getTime() - parseISO(b.deadline).getTime();
          break;
      }

      return sortDirection === "asc" ? comparison : -comparison;
    });

    return sorted;
  }, [tasks, searchQuery, statusFilter, sortKey, sortDirection]);

  const hasFilters = searchQuery.trim() !== "" || statusFilter !== "all";

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection(key === "deadline" || key === "createdAt" ? "asc" : "asc");
    }
  };

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  const renderSortIndicator = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="h-3 w-3 opacity-40" />;
    }
    return sortDirection === "asc" ? (
      <ChevronUp className="h-3.5 w-3.5 text-primary" />
    ) : (
      <ChevronDown className="h-3.5 w-3.5 text-primary" />
    );
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher une tâche..."
            className="h-9 pl-9 pr-8 bg-background border-input shadow-sm focus-visible:ring-1"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Effacer la recherche"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {canCreateTask && (
          <Button
            onClick={onCreate}
            className="gap-2 h-9 shadow-sm shrink-0"
          >
            <Plus className="h-4 w-4" />
            Nouvelle tâche
          </Button>
        )}
      </div>

      {/* Status filter chips + counts */}
      <div className="flex flex-wrap items-center gap-2">
        <FilterChip
          active={statusFilter === "all"}
          onClick={() => setStatusFilter("all")}
          label="Toutes"
          count={counts.all}
        />
        {(Object.keys(TASK_STATUS_LABELS) as TaskStatus[]).map((status) => (
          <FilterChip
            key={status}
            active={statusFilter === status}
            onClick={() => setStatusFilter(status)}
            label={TASK_STATUS_LABELS[status]}
            count={counts[status]}
            status={status}
          />
        ))}
        {counts.overdue > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive">
            <Clock className="h-3 w-3" />
            {counts.overdue} en retard
          </span>
        )}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-border/50 bg-muted/30 hover:bg-muted/30">
              <TableHead className="h-11 pl-5 pr-4">
                <button
                  type="button"
                  onClick={() => handleSort("name")}
                  className="inline-flex items-center gap-1.5 font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  <ClipboardList className="h-3.5 w-3.5 text-primary/70" />
                  <span className="uppercase text-[11px] tracking-wider">
                    Tâche
                  </span>
                  {renderSortIndicator("name")}
                </button>
              </TableHead>
              <TableHead className="h-11 px-4 hidden md:table-cell">
                <span className="uppercase text-[11px] tracking-wider">
                  Description
                </span>
              </TableHead>
              <TableHead className="h-11 px-4">
                <button
                  type="button"
                  onClick={() => handleSort("createdAt")}
                  className="inline-flex items-center gap-1.5 font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  <span className="uppercase text-[11px] tracking-wider">
                    Créée le
                  </span>
                  {renderSortIndicator("createdAt")}
                </button>
              </TableHead>
              <TableHead className="h-11 px-4">
                <span className="uppercase text-[11px] tracking-wider">
                  Début
                </span>
              </TableHead>
              <TableHead className="h-11 px-4">
                <button
                  type="button"
                  onClick={() => handleSort("deadline")}
                  className="inline-flex items-center gap-1.5 font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  <Clock className="h-3.5 w-3.5 text-primary/70" />
                  <span className="uppercase text-[11px] tracking-wider">
                    Échéance
                  </span>
                  {renderSortIndicator("deadline")}
                </button>
              </TableHead>
              <TableHead className="h-11 px-4">
                <button
                  type="button"
                  onClick={() => handleSort("status")}
                  className="inline-flex items-center gap-1.5 font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  <span className="uppercase text-[11px] tracking-wider">
                    Statut
                  </span>
                  {renderSortIndicator("status")}
                </button>
              </TableHead>
              <TableHead className="h-11 px-4 text-right pr-5">
                <span className="uppercase text-[11px] tracking-wider">
                  Actions
                </span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <TableRow
                  key={`skeleton-${i}`}
                  className="border-b border-border/50 last:border-0"
                >
                  <TableCell className="py-4 pl-5 pr-4">
                    <Skeleton className="h-4 w-40" />
                  </TableCell>
                  <TableCell className="py-4 px-4 hidden md:table-cell">
                    <Skeleton className="h-4 w-28" />
                  </TableCell>
                  <TableCell className="py-4 px-4">
                    <Skeleton className="h-4 w-24" />
                  </TableCell>
                  <TableCell className="py-4 px-4">
                    <Skeleton className="h-4 w-24" />
                  </TableCell>
                  <TableCell className="py-4 px-4">
                    <Skeleton className="h-4 w-24" />
                  </TableCell>
                  <TableCell className="py-4 px-4">
                    <Skeleton className="h-8 w-[150px] rounded-md" />
                  </TableCell>
                  <TableCell className="py-4 px-4 pr-5">
                    <div className="flex items-center justify-end gap-2">
                      <Skeleton className="h-8 w-8 rounded-md" />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : filteredTasks.length === 0 ? (
              <TableRow className="border-0 hover:bg-transparent">
                <TableCell colSpan={7} className="py-14">
                  <div className="flex flex-col items-center gap-3 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                      {hasFilters ? (
                        <Search className="h-5 w-5 text-muted-foreground/60" />
                      ) : (
                        <ClipboardList className="h-5 w-5 text-muted-foreground/60" />
                      )}
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-foreground">
                        {hasFilters
                          ? "Aucune tâche ne correspond à votre recherche"
                          : "Aucune tâche pour ce chantier"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {hasFilters
                          ? "Essayez de modifier les filtres appliqués."
                          : "Créez votre première tâche pour suivre l'avancement du chantier."}
                      </p>
                    </div>
                    {hasFilters ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={resetFilters}
                        className="h-8 gap-1.5"
                      >
                        <X className="h-3.5 w-3.5" />
                        Réinitialiser les filtres
                      </Button>
                    ) : (
                      canCreateTask && (
                        <Button
                          size="sm"
                          onClick={onCreate}
                          className="h-8 gap-1.5"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Nouvelle tâche
                        </Button>
                      )
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredTasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  canUpdateTask={canUpdateTask}
                  canUpdateTaskStatus={canUpdateTaskStatus}
                  canDeleteTask={canDeleteTask}
                  isUpdating={statusUpdatingIds?.has(task.id) ?? false}
                  onUpdateStatus={onUpdateStatus}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))
            )}
          </TableBody>
        </Table>

        {/* Footer */}
        {!loading && filteredTasks.length > 0 && (
          <div className="flex items-center justify-between border-t border-border/50 bg-muted/20 px-5 py-2.5">
            <p className="text-xs text-muted-foreground">
              {filteredTasks.length} tâche
              {filteredTasks.length > 1 ? "s" : ""} affichée
              {filteredTasks.length > 1 ? "s" : ""} sur {tasks.length}
            </p>
            <div className="hidden items-center gap-3 text-[11px] text-muted-foreground sm:flex">
              {(Object.keys(TASK_STATUS_LABELS) as TaskStatus[]).map(
                (status) => (
                  <span key={status} className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        TASK_STATUS_DOT_STYLES[status],
                      )}
                    />
                    {TASK_STATUS_LABELS[status]}
                  </span>
                ),
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Row ──────────────────────────────────────────────
interface TaskRowProps {
  task: Task;
  canUpdateTask: boolean;
  canUpdateTaskStatus: boolean;
  canDeleteTask: boolean;
  isUpdating: boolean;
  onUpdateStatus?: (taskId: number, status: TaskStatus) => void;
  onEdit?: (task: Task) => void;
  onDelete?: (taskId: number) => void;
}

function TaskRow({
  task,
  canUpdateTask,
  canUpdateTaskStatus,
  canDeleteTask,
  isUpdating,
  onUpdateStatus,
  onEdit,
  onDelete,
}: TaskRowProps) {
  const deadline = parseISO(task.deadline);
  const isOverdue = task.status !== "completed" && isPast(deadline);
  const daysLeft = differenceInCalendarDays(deadline, new Date());

  const deadlineHint = task.status === "completed"
    ? null
    : isOverdue
      ? `En retard de ${Math.abs(daysLeft)} j`
      : daysLeft === 0
        ? "Aujourd'hui"
        : daysLeft === 1
          ? "Demain"
          : `Dans ${daysLeft} j`;

  return (
    <TableRow
      className={cn(
        "group border-b border-border/50 transition-colors hover:bg-muted/40 last:border-0",
        isOverdue && "bg-destructive/[0.02]",
      )}
    >
      <TableCell className="py-3.5 pl-5 pr-4">
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "mt-1.5 h-2 w-2 shrink-0 rounded-full",
              TASK_STATUS_DOT_STYLES[task.status],
            )}
          />
          <div className="min-w-0">
            <span
              className={cn(
                "block font-medium text-foreground",
                task.status === "completed" && "text-muted-foreground line-through decoration-muted-foreground/40",
              )}
            >
              {task.name}
            </span>
            <span className="block text-[11px] text-muted-foreground/80 md:hidden">
              {task.description
                ? task.description.length > 60
                  ? `${task.description.slice(0, 60)}…`
                  : task.description
                : "—"}
            </span>
          </div>
        </div>
      </TableCell>

      <TableCell className="py-3.5 px-4 hidden md:table-cell max-w-xs">
        {task.description ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="block truncate text-muted-foreground cursor-help">
                {task.description}
              </span>
            </TooltipTrigger>
            <TooltipContent className="max-w-sm whitespace-pre-wrap">
              {task.description}
            </TooltipContent>
          </Tooltip>
        ) : (
          <span className="text-muted-foreground/50">—</span>
        )}
      </TableCell>

      <TableCell className="py-3.5 px-4 whitespace-nowrap">
        <span className="text-sm text-muted-foreground">
          {format(parseISO(task.createdAt), "dd MMMM yyyy", { locale: fr })}
        </span>
      </TableCell>

      <TableCell className="py-3.5 px-4 whitespace-nowrap">
        <span className="text-sm text-muted-foreground">
          {task.startDate
            ? format(parseISO(task.startDate), "dd MMMM yyyy", { locale: fr })
            : "—"}
        </span>
      </TableCell>

      <TableCell className="py-3.5 px-4 whitespace-nowrap">
        <div className="flex flex-col gap-0.5">
          <span
            className={cn(
              "text-sm",
              isOverdue
                ? "font-medium text-destructive"
                : "text-foreground/90",
            )}
          >
            {format(deadline, "dd MMMM yyyy", { locale: fr })}
          </span>
          {deadlineHint && (
            <span
              className={cn(
                "text-[11px]",
                isOverdue
                  ? "text-destructive/80"
                  : "text-muted-foreground",
              )}
            >
              {deadlineHint}
            </span>
          )}
        </div>
      </TableCell>

      <TableCell className="py-3.5 px-4">
        {canUpdateTaskStatus ? (
          <CustomSelect
            options={TASK_STATUS_OPTIONS}
            value={task.status}
            onValueChange={(v) =>
              onUpdateStatus?.(task.id, v as TaskStatus)
            }
            placeholder="Statut"
            disabled={isUpdating}
            className="h-8 w-[150px] text-xs"
          />
        ) : (
          <span className="text-xs text-muted-foreground">
            {TASK_STATUS_LABELS[task.status]}
          </span>
        )}
      </TableCell>

      <TableCell className="py-3.5 px-4 pr-5">
        <div className="flex items-center justify-end gap-2">
          {canUpdateTask && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onEdit?.(task)}
                  className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
                >
                  <span className="sr-only">Modifier le nom de la tâche</span>
                  <Pencil className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Modifier le nom de la tâche</TooltipContent>
            </Tooltip>
          )}
          {canDeleteTask && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onDelete?.(task.id)}
                  className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                >
                  <span className="sr-only">Supprimer la tâche</span>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Supprimer la tâche</TooltipContent>
            </Tooltip>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}

// ── Filter chip ─────────────────────────────────────
interface FilterChipProps {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
  status?: TaskStatus;
}

function FilterChip({
  active,
  onClick,
  label,
  count,
  status,
}: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
        !active &&
          "border-border bg-background text-muted-foreground hover:bg-muted/60 hover:text-foreground",
        active && !status && "border-primary bg-primary text-primary-foreground",
        active && status && TASK_STATUS_CHIP_STYLES[status],
      )}
    >
      {status && (
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            active ? "bg-white" : TASK_STATUS_DOT_STYLES[status],
          )}
        />
      )}
      {label}
      <span
        className={cn(
          "rounded-full px-1.5 text-[10px] font-semibold tabular-nums",
          active
            ? "bg-white/20"
            : "bg-muted text-muted-foreground",
        )}
      >
        {count}
      </span>
    </button>
  );
}
