import { useCallback, useEffect, useMemo, useState, ReactNode } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock,
  Hash,
  IdCard,
  Info,
  KeyRound,
  Layers,
  ListChecks,
  Loader2,
  RefreshCw,
  Save,
  Shield,
  User,
  UserRoundPen,
  Users,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NotFound } from "@/pages/NotFound";
import { isNotFoundError, isValidId } from "@/lib/api-error";
import { StatusBanner } from "@/components/reusables/status-banner";
import {
  ProductFormActions,
  ProductFormSection,
  ProductSummaryCard,
  ProductSummaryRow,
} from "@/components/reusables/ProductFormLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { useForm, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { permissionGroups, permissionLabels } from "@/lib/role-permissions";
import { PermissionName } from "@/models/permissions.enum";
import { RoleResponse } from "@/models/Role.model";
import { Account } from "@/models/Account.model";
import { getRoleById, updateRole } from "@/services/role.service";
import { listAccounts } from "@/services/account.service";
import { useAuthStore } from "@/store/authStore";

type PageTab = "informations" | "modify";

const roleNameSchema = z.object({
  name: z.string().trim().min(1, "Le nom du rôle est requis"),
});

type RoleNameForm = z.infer<typeof roleNameSchema>;

const totalPermissions = permissionGroups.reduce(
  (sum, group) => sum + group.permissions.length,
  0,
);

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function extractApiErrorMessage(err: unknown, fallback: string): string {
  if (isAxiosError(err)) {
    if (err.response?.data?.message) {
      const message = err.response.data.message;
      return Array.isArray(message) ? message.join(", ") : String(message);
    }
    if (!err.response) {
      return "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.";
    }
  }
  return err instanceof Error ? err.message : fallback;
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return format(parsed, "dd MMMM yyyy", { locale: fr });
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return format(parsed, "dd MMMM yyyy 'à' HH:mm", { locale: fr });
}

function getRolePermissionNames(role: RoleResponse | null): string[] {
  if (!role || !Array.isArray(role.permissions)) return [];
  const names: string[] = [];
  (role.permissions as any[]).forEach((perm) => {
    if (typeof perm === "object" && perm !== null && perm.name) {
      names.push(perm.name);
    } else if (typeof perm === "string") {
      names.push(perm);
    }
  });
  return Array.from(new Set(names));
}

function getInitials(account: Account): string {
  const first = account.firstname?.trim()?.[0] ?? "";
  const last = account.lastname?.trim()?.[0] ?? "";
  return `${first}${last}`.toUpperCase() || "?";
}

// ─────────────────────────────────────────────────────────────────────────────
// Small display components
// ─────────────────────────────────────────────────────────────────────────────

function VitalTile({
  icon,
  label,
  value,
  hint,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-border/70 bg-background p-4 shadow-sm">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {icon}
        {label}
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        {icon}
        {label}
      </span>
      <span className="text-right text-sm font-medium text-foreground">
        {value}
      </span>
    </div>
  );
}

function RoleOverview({
  role,
  permissionNames,
  usersTotal,
  usersLoading,
}: {
  role: RoleResponse;
  permissionNames: string[];
  usersTotal: number;
  usersLoading: boolean;
}) {
  const permissionSet = useMemo(() => new Set(permissionNames), [
    permissionNames,
  ]);

  const coveredGroups = permissionGroups
    .map((group) => ({
      group,
      count: group.permissions.filter((perm) => permissionSet.has(perm))
        .length,
    }))
    .filter((item) => item.count > 0);

  const isAssigned = usersTotal > 0;

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-border/70 bg-muted/30 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Données vitales du rôle
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Vue d'ensemble des utilisateurs et des permissions associés.
            </p>
          </div>
        </div>
        <span
          className={cn(
            "inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium",
            isAssigned
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-400"
              : "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950/30 dark:text-slate-400",
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              isAssigned ? "bg-emerald-500" : "bg-slate-400",
            )}
          />
          {isAssigned ? "Rôle attribué" : "Rôle non attribué"}
        </span>
      </div>

      <div className="space-y-6 p-6">
        {/* Key metrics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <VitalTile
            icon={<Users className="h-3.5 w-3.5" />}
            label="Utilisateurs"
            value={usersLoading ? "…" : String(usersTotal)}
            hint="Comptes ayant ce rôle"
          />
          <VitalTile
            icon={<KeyRound className="h-3.5 w-3.5" />}
            label="Permissions"
            value={String(permissionNames.length)}
            hint="Permissions accordées"
          />
          <VitalTile
            icon={<Layers className="h-3.5 w-3.5" />}
            label="Domaines"
            value={`${coveredGroups.length} / ${permissionGroups.length}`}
            hint="Groupes fonctionnels couverts"
          />
          <VitalTile
            icon={<CalendarDays className="h-3.5 w-3.5" />}
            label="Créé le"
            value={formatDate(role.createdAt)}
            hint="Date de création du rôle"
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Role metadata */}
          <div className="rounded-xl border border-border/70 bg-background p-5">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
              <IdCard className="h-4 w-4 text-primary" />
              Informations du rôle
            </h3>
            <div className="divide-y divide-border/60">
              <DetailRow
                icon={<Hash className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Identifiant"
                value={`#${role.id}`}
              />
              <DetailRow
                icon={<Shield className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Nom du rôle"
                value={role.name}
              />
              <DetailRow
                icon={
                  <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                }
                label="Créé le"
                value={formatDateTime(role.createdAt)}
              />
              <DetailRow
                icon={<Clock className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Mis à jour le"
                value={formatDateTime(role.updatedAt)}
              />
            </div>
          </div>

          {/* Covered permission domains */}
          <div className="rounded-xl border border-border/70 bg-background p-5">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
              <ListChecks className="h-4 w-4 text-primary" />
              Domaines de permissions
            </h3>
            {coveredGroups.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                <KeyRound className="h-7 w-7 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">
                  Aucune permission attribuée à ce rôle.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {coveredGroups.map(({ group, count }) => {
                  const Icon = group.icon;
                  return (
                    <div
                      key={group.entity}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/20 px-3 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className="truncate text-sm font-medium text-foreground">
                          {group.entity}
                        </span>
                      </div>
                      <span className="shrink-0 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                        {count} permission{count !== 1 ? "s" : ""}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Users list
// ─────────────────────────────────────────────────────────────────────────────

function RoleUsersSection({
  users,
  total,
  page,
  pageSize,
  loading,
  error,
  currentAccountId,
  onPageChange,
  onRefresh,
}: {
  users: Account[];
  total: number;
  page: number;
  pageSize: number;
  loading: boolean;
  error: string | null;
  currentAccountId?: number;
  onPageChange: (page: number) => void;
  onRefresh: () => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex flex-col gap-3 border-b border-border/70 bg-muted/30 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Utilisateurs avec ce rôle
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Liste des comptes auxquels ce rôle est actuellement attribué.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-sm">
            <Users className="h-3.5 w-3.5 text-primary" />
            {total} utilisateur{total !== 1 ? "s" : ""}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={loading}
            className="h-8 gap-2 border-border shadow-sm"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", loading && "animate-spin")}
            />
            Actualiser
          </Button>
        </div>
      </div>

      {loading && users.length === 0 ? (
        <div className="flex items-center justify-center py-12">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-7 w-7 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Chargement des utilisateurs...
            </p>
          </div>
        </div>
      ) : error ? (
        <div className="space-y-3 p-5">
          <StatusBanner
            variant="danger"
            title="Erreur de chargement des utilisateurs"
            description={error}
          />
          <Button variant="outline" onClick={onRefresh} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Réessayer
          </Button>
        </div>
      ) : users.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <User className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-foreground">
            Aucun utilisateur avec ce rôle
          </p>
          <p className="max-w-md text-xs text-muted-foreground">
            Attribuez ce rôle à un compte depuis la gestion des comptes pour
            qu'il apparaisse dans cette liste.
          </p>
        </div>
      ) : (
        <div className="relative">
          {loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/60 backdrop-blur-[1px]">
              <div className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-muted-foreground shadow-sm">
                <Loader2 className="h-4 w-4 animate-spin" />
                Mise à jour...
              </div>
            </div>
          )}
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="px-6 text-xs uppercase tracking-wider">
                  Utilisateur
                </TableHead>
                <TableHead className="px-6 text-xs uppercase tracking-wider">
                  Nom d'utilisateur
                </TableHead>
                <TableHead className="px-6 text-xs uppercase tracking-wider">
                  Statut
                </TableHead>
                <TableHead className="px-6 text-xs uppercase tracking-wider">
                  Créé le
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((account) => {
                const isCurrent = currentAccountId === account.id;
                return (
                  <TableRow key={account.id}>
                    <TableCell className="px-6">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary ring-1 ring-primary/20">
                          {getInitials(account)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate font-medium text-foreground">
                              {account.firstname} {account.lastname}
                            </span>
                            {isCurrent && (
                              <Badge variant="secondary" className="text-xs">
                                Vous
                              </Badge>
                            )}
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            Compte #{account.id}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-6">
                      <div className="flex items-center gap-2 text-foreground/80">
                        <User className="h-3.5 w-3.5 text-muted-foreground" />
                        {account.username}
                      </div>
                    </TableCell>
                    <TableCell className="px-6">
                      {account.confirmed ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-400">
                          <CheckCircle2 className="h-3 w-3" />
                          Confirmé
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-400">
                          <Clock className="h-3 w-3" />
                          En attente
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-6 text-muted-foreground">
                      {formatDate(account.createdAt)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {!error && !loading && users.length > 0 && totalPages > 1 && (
        <div className="flex flex-col gap-3 border-t border-border/60 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            Page {page} sur {totalPages} — {total} utilisateur
            {total !== 1 ? "s" : ""} au total
          </p>
          <Pagination className="mx-0 w-auto">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  onClick={() => {
                    if (page > 1) onPageChange(page - 1);
                  }}
                  className={cn(
                    page <= 1 && "pointer-events-none opacity-50",
                  )}
                />
              </PaginationItem>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (pageNumber) => (
                  <PaginationItem key={pageNumber}>
                    <PaginationLink
                      onClick={() => onPageChange(pageNumber)}
                      isActive={pageNumber === page}
                    >
                      {pageNumber}
                    </PaginationLink>
                  </PaginationItem>
                ),
              )}
              <PaginationItem>
                <PaginationNext
                  onClick={() => {
                    if (page < totalPages) onPageChange(page + 1);
                  }}
                  className={cn(
                    page >= totalPages && "pointer-events-none opacity-50",
                  )}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Modify tab
// ─────────────────────────────────────────────────────────────────────────────

function RoleModifyTab({
  role,
  usersTotal,
  canUpdate,
  isOwnRole,
  isSaving,
  error,
  form,
  selectedPermissions,
  setSelectedPermissions,
  openGroups,
  setOpenGroups,
  onSubmit,
  onReset,
}: {
  role: RoleResponse;
  usersTotal: number;
  canUpdate: boolean;
  isOwnRole: boolean;
  isSaving: boolean;
  error: string | null;
  form: UseFormReturn<RoleNameForm>;
  selectedPermissions: Record<string, boolean>;
  setSelectedPermissions: (
    updater:
      | Record<string, boolean>
      | ((prev: Record<string, boolean>) => Record<string, boolean>),
  ) => void;
  openGroups: Record<string, boolean>;
  setOpenGroups: (
    updater:
      | Record<string, boolean>
      | ((prev: Record<string, boolean>) => Record<string, boolean>),
  ) => void;
  onSubmit: (data: RoleNameForm) => Promise<void>;
  onReset: () => void;
}) {
  const isDisabled = isSaving || !canUpdate;
  const watchedName = form.watch("name");

  const selectedCount = Object.keys(selectedPermissions).filter(
    (key) => selectedPermissions[key],
  ).length;
  const coveredGroups = permissionGroups.filter((group) =>
    group.permissions.some((permKey) => selectedPermissions[permKey]),
  ).length;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        {!canUpdate && (
          <div className="mb-6">
            <StatusBanner
              variant="warning"
              title="Mode lecture seule"
              description={
                isOwnRole
                  ? "Vous ne pouvez pas modifier votre propre rôle."
                  : "Vous n'avez pas la permission de modifier ce rôle."
              }
            />
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          {/* ── Main form column ────────────────────────── */}
          <div className="space-y-6">
            {error && (
              <StatusBanner
                variant="danger"
                title="Erreur de modification du rôle"
                description={error}
              />
            )}

            {/* 1. General information */}
            <ProductFormSection
              step="01"
              icon={<Shield className="h-5 w-5" />}
              title="Informations du rôle"
              description="Modifiez le nom du rôle pour faciliter son identification."
            >
              <div className="grid grid-cols-1 gap-5">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <Shield className="h-3.5 w-3.5 text-muted-foreground" />
                        Nom du rôle
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Ex: Administrateur, Gestionnaire..."
                          disabled={isDisabled}
                          className="h-11"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </ProductFormSection>

            {/* 2. Permissions */}
            <ProductFormSection
              step="02"
              icon={<ListChecks className="h-5 w-5" />}
              title="Permissions d'accès"
              description="Activez les permissions à accorder à ce rôle, regroupées par domaine fonctionnel."
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/30 px-4 py-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <KeyRound className="h-4 w-4 text-primary" />
                    <span>
                      <span className="font-semibold text-foreground">
                        {selectedCount}
                      </span>{" "}
                      permission{selectedCount !== 1 ? "s" : ""} sélectionnée
                      {selectedCount !== 1 ? "s" : ""} sur {totalPermissions}
                    </span>
                  </div>
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                    {coveredGroups} / {permissionGroups.length} domaine
                    {permissionGroups.length !== 1 ? "s" : ""}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                  {permissionGroups.map((group) => {
                    const Icon = group.icon;
                    const isOpen = openGroups[group.entity] ?? true;
                    const groupSelectedCount = group.permissions.filter(
                      (permKey) => selectedPermissions[permKey],
                    ).length;

                    return (
                      <Collapsible
                        key={group.entity}
                        open={isOpen}
                        onOpenChange={(open) =>
                          setOpenGroups((prev) => ({
                            ...prev,
                            [group.entity]: open,
                          }))
                        }
                        className="self-start rounded-xl border border-border/70 bg-background p-3 shadow-sm transition-colors hover:border-border"
                      >
                        <CollapsibleTrigger className="flex w-full items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
                              <Icon className="h-4 w-4" />
                            </div>
                            <span className="truncate text-sm font-medium text-foreground">
                              {group.entity}
                            </span>
                            {groupSelectedCount > 0 && (
                              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                                {groupSelectedCount}
                              </span>
                            )}
                          </div>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                              isOpen ? "rotate-0" : "-rotate-90"
                            }`}
                          />
                        </CollapsibleTrigger>
                        <CollapsibleContent className="mt-3 space-y-1 border-t border-border/60 pt-2">
                          {group.permissions.map((permKey) => (
                            <div
                              key={permKey}
                              className="flex items-center justify-between gap-2 rounded-md px-2.5 py-2 transition-colors hover:bg-muted/50"
                            >
                              <Label
                                htmlFor={`update-role-${role.id}-perm-${permKey}`}
                                className="flex-1 cursor-pointer text-sm font-normal"
                              >
                                {permissionLabels[permKey] ?? permKey}
                              </Label>
                              <Switch
                                id={`update-role-${role.id}-perm-${permKey}`}
                                checked={!!selectedPermissions[permKey]}
                                onCheckedChange={(checked) =>
                                  setSelectedPermissions((prev) => ({
                                    ...prev,
                                    [permKey]: checked,
                                  }))
                                }
                                disabled={isDisabled}
                              />
                            </div>
                          ))}
                        </CollapsibleContent>
                      </Collapsible>
                    );
                  })}
                </div>
              </div>
            </ProductFormSection>

            {/* Actions */}
            <ProductFormActions
              note={
                canUpdate
                  ? "Le nom du rôle est obligatoire. Les permissions sélectionnées peuvent être modifiées ultérieurement."
                  : isOwnRole
                    ? "Vous ne pouvez pas modifier votre propre rôle."
                    : "Vous n'avez pas la permission de modifier ce rôle."
              }
            >
              {canUpdate && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onReset}
                    disabled={isDisabled}
                    className="h-11 px-6"
                  >
                    Annuler
                  </Button>
                  <Button
                    type="submit"
                    disabled={isDisabled}
                    className="h-11 gap-2 px-6 shadow-sm"
                  >
                    {isSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Enregistrer les modifications
                  </Button>
                </>
              )}
            </ProductFormActions>
          </div>

          {/* ── Summary sidebar ─────────────────────────── */}
          <aside className="lg:sticky lg:top-6">
            <ProductSummaryCard>
              <ProductSummaryRow
                icon={<Shield className="h-3.5 w-3.5" />}
                label="Nom"
                value={watchedName?.trim() ?? ""}
                placeholder="Non renseigné"
              />
              <ProductSummaryRow
                icon={<ListChecks className="h-3.5 w-3.5" />}
                label="Permissions"
                value={`${selectedCount} / ${totalPermissions}`}
                placeholder="0"
              />
              <ProductSummaryRow
                icon={<Layers className="h-3.5 w-3.5" />}
                label="Domaines couverts"
                value={`${coveredGroups} / ${permissionGroups.length}`}
                placeholder="0"
              />
              <ProductSummaryRow
                icon={<Users className="h-3.5 w-3.5" />}
                label="Utilisateurs"
                value={String(usersTotal)}
                placeholder="0"
              />
            </ProductSummaryCard>

            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3.5 text-sm text-primary">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="text-xs leading-relaxed text-foreground/80">
                Une permission détermine les pages et actions accessibles aux
                utilisateurs portant ce rôle. Vérifiez votre sélection avant
                d'enregistrer les modifications.
              </p>
            </div>
          </aside>
        </div>
      </form>
    </Form>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────

export function RoleDetails() {
  const { id } = useParams<{ id: string }>();
  const roleId = Number(id);
  const navigate = useNavigate();
  const location = useLocation();

  const currentAccount = useAuthStore((state) => state.account);
  const currentRole = useAuthStore((state) => state.role);
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = useMemo(
    () => new Set(permissions?.map((p) => p.name) ?? []),
    [permissions],
  );
  const canUpdateRolePermission = permissionSet.has(
    PermissionName.UPDATE_ROLE,
  );

  const [pageTab, setPageTab] = useState<PageTab>(() =>
    new URLSearchParams(location.search).get("tab") === "modify"
      ? "modify"
      : "informations",
  );

  // ── Role data ────────────────────────────────────────
  const [role, setRole] = useState<RoleResponse | null>(null);
  const [loadingRole, setLoadingRole] = useState(true);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [roleNotFound, setRoleNotFound] = useState(false);

  // ── Role users ───────────────────────────────────────
  const [users, setUsers] = useState<Account[]>([]);
  const [usersTotal, setUsersTotal] = useState(0);
  const [usersPage, setUsersPage] = useState(1);
  const [usersPageSize, setUsersPageSize] = useState(10);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);

  // ── Update form ──────────────────────────────────────
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(
    Object.fromEntries(permissionGroups.map((g) => [g.entity, true])),
  );
  const [selectedPermissions, setSelectedPermissions] = useState<
    Record<string, boolean>
  >({});

  const form = useForm<RoleNameForm>({
    resolver: zodResolver(roleNameSchema),
    defaultValues: { name: "" },
  });

  const fetchRole = useCallback(
    async (showLoader = true) => {
      if (!isValidId(roleId)) {
        setRoleNotFound(true);
        setLoadingRole(false);
        return;
      }

      setRoleNotFound(false);
      if (showLoader) setLoadingRole(true);
      setRoleError(null);
      try {
        const response = await getRoleById(roleId);
        setRole(response.data);
      } catch (err: unknown) {
        if (isNotFoundError(err)) {
          setRoleNotFound(true);
          return;
        }
        const message = extractApiErrorMessage(
          err,
          "Erreur lors du chargement du rôle",
        );
        setRoleError(message);
        toast.error("Impossible de charger le rôle", {
          description: message,
        });
      } finally {
        if (showLoader) setLoadingRole(false);
      }
    },
    [roleId],
  );

  const fetchUsers = useCallback(
    async (pageToFetch: number) => {
      if (!Number.isFinite(roleId) || roleId <= 0) {
        setUsersLoading(false);
        return;
      }

      setUsersLoading(true);
      setUsersError(null);
      try {
        const response = await listAccounts({
          page: pageToFetch,
          pageSize: 10,
          filters: { roleId },
        });
        setUsers(response.data.items ?? []);
        setUsersTotal(response.data.total ?? 0);
        setUsersPage(response.data.page ?? pageToFetch);
        setUsersPageSize(response.data.pageSize || 10);
      } catch (err: unknown) {
        const message = extractApiErrorMessage(
          err,
          "Erreur lors du chargement des utilisateurs",
        );
        setUsersError(message);
        toast.error("Impossible de charger les utilisateurs du rôle", {
          description: message,
        });
      } finally {
        setUsersLoading(false);
      }
    },
    [roleId],
  );

  useEffect(() => {
    fetchRole();
  }, [fetchRole]);

  useEffect(() => {
    setUsersPage(1);
    fetchUsers(1);
  }, [fetchUsers]);

  const rolePermissionNames = useMemo(
    () => getRolePermissionNames(role),
    [role],
  );

  const initializeFromRole = useCallback(
    (targetRole: RoleResponse | null) => {
      if (!targetRole) return;
      form.reset({ name: targetRole.name });

      const initial: Record<string, boolean> = {};
      getRolePermissionNames(targetRole).forEach((name) => {
        initial[name] = true;
      });
      setSelectedPermissions(initial);
    },
    [form],
  );

  useEffect(() => {
    initializeFromRole(role);
  }, [role, initializeFromRole]);

  const isOwnRole = currentRole?.id === role?.id;
  const canUpdate = canUpdateRolePermission && !isOwnRole;

  const handleSubmit = async (data: RoleNameForm) => {
    if (!role || !canUpdate) return;

    setIsSaving(true);
    setSaveError(null);

    const selected = Object.keys(selectedPermissions).filter(
      (key) => selectedPermissions[key],
    );

    try {
      await updateRole(role.id, {
        name: data.name.trim(),
        permissions: selected,
      });
      toast.success("Rôle mis à jour avec succès");
      await fetchRole(false);
    } catch (err: unknown) {
      const message = extractApiErrorMessage(
        err,
        "Une erreur est survenue lors de la modification du rôle.",
      );
      setSaveError(message);
      toast.error("Impossible de modifier le rôle", {
        description: message,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    initializeFromRole(role);
    setSaveError(null);
  };

  const handleUsersPageChange = (page: number) => {
    setUsersPage(page);
    fetchUsers(page);
  };

  // ── Loading state ────────────────────────────────────
  if (loadingRole) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Chargement du rôle...
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // ── Not found state ──────────────────────────────────
  if (roleNotFound) {
    return <NotFound />;
  }

  // ── Error state ──────────────────────────────────────
  if (roleError || !role) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
          <Shield className="h-12 w-12 text-muted-foreground/40" />
          <div className="text-center">
            <h2 className="mb-1 text-xl font-semibold text-foreground">
              Rôle introuvable
            </h2>
            <p className="mb-4 text-sm text-muted-foreground">
              {roleError ?? "Ce rôle n'existe pas ou a été supprimé."}
            </p>
            <Button
              variant="outline"
              onClick={() => navigate("/permissions")}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Retour aux rôles
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      {/* ── Back button ─────────────────────────────────── */}
      <div className="mb-6 flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => navigate("/permissions")}
          className="-ml-3 gap-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux rôles
        </Button>
      </div>

      {/* ── Header ──────────────────────────────────────── */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <Shield className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <p className="mb-0.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Rôles &amp; permissions / Fiche rôle
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-3xl font-bold tracking-tight text-foreground">
                {role.name}
              </h1>
              {isOwnRole && (
                <Badge variant="secondary" className="text-xs">
                  Votre rôle
                </Badge>
              )}
            </div>
            <p className="mt-1 text-muted-foreground">
              Détails, utilisateurs et permissions du rôle{" "}
              <span className="font-medium text-foreground">#{role.id}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-sm">
            <Users className="h-3.5 w-3.5 text-primary" />
            Utilisateurs : {usersLoading ? "…" : usersTotal}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-sm">
            <KeyRound className="h-3.5 w-3.5 text-primary" />
            {rolePermissionNames.length} permission
            {rolePermissionNames.length !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* ── Page Tabs: Informations / Modifier ──────────── */}
      <Tabs
        value={pageTab}
        onValueChange={(v) => setPageTab(v as PageTab)}
        className="w-full"
      >
        <TabsList className="grid h-auto w-full max-w-md grid-cols-2 gap-1 rounded-xl bg-muted/70 p-1">
          <TabsTrigger
            value="informations"
            className="gap-2 rounded-lg py-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
          >
            <IdCard className="h-4 w-4" />
            Informations
          </TabsTrigger>
          <TabsTrigger
            value="modify"
            className="gap-2 rounded-lg py-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
          >
            <UserRoundPen className="h-4 w-4" />
            Modifier
          </TabsTrigger>
        </TabsList>

        {/* ── Informations tab ──────────────────────────── */}
        <TabsContent value="informations" className="mt-6">
          <div className="space-y-8">
            <RoleOverview
              role={role}
              permissionNames={rolePermissionNames}
              usersTotal={usersTotal}
              usersLoading={usersLoading}
            />
            <RoleUsersSection
              users={users}
              total={usersTotal}
              page={usersPage}
              pageSize={usersPageSize}
              loading={usersLoading}
              error={usersError}
              currentAccountId={currentAccount?.id}
              onPageChange={handleUsersPageChange}
              onRefresh={() => fetchUsers(usersPage)}
            />
          </div>
        </TabsContent>

        {/* ── Modify tab ────────────────────────────────── */}
        <TabsContent value="modify" className="mt-6">
          <RoleModifyTab
            role={role}
            usersTotal={usersTotal}
            canUpdate={canUpdate}
            isOwnRole={isOwnRole}
            isSaving={isSaving}
            error={saveError}
            form={form}
            selectedPermissions={selectedPermissions}
            setSelectedPermissions={setSelectedPermissions}
            openGroups={openGroups}
            setOpenGroups={setOpenGroups}
            onSubmit={handleSubmit}
            onReset={handleReset}
          />
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
}
