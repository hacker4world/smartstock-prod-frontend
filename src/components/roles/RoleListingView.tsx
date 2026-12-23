import { ReactNode } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { RoleResponse } from "@/models/Role.model";
import {
  Filter,
  List,
  Loader2,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  Trash2,
  X,
  Eye,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return format(parsed, "dd MMMM yyyy", { locale: fr });
}

// ─────────────────────────────────────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────────────────────────────────────

export interface RoleListingViewProps {
  roles: RoleResponse[];
  total: number;
  isLoading: boolean;
  error: string | null;
  isFiltered: boolean;

  // Search
  searchQuery: string;
  onSearchInputChange: (value: string) => void;
  onClearSearch: () => void;
  onResetFilters: () => void;

  // Actions
  onRefresh: () => void;
  onOpenCreate: () => void;
  onViewRole?: (role: RoleResponse) => void;
  onEditRole: (role: RoleResponse) => void;
  onDeleteRole: (role: RoleResponse) => void;
  currentRoleId: number | undefined;
  canCreate?: boolean;
  canView?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;

  /** Additional content rendered by the page (delete confirmation, ...) */
  children?: ReactNode;
}

// ─────────────────────────────────────────────────────────────────────────────
// Main view
// ─────────────────────────────────────────────────────────────────────────────

export function RoleListingView({
  roles,
  total,
  isLoading,
  error,
  isFiltered,
  searchQuery,
  onSearchInputChange,
  onClearSearch,
  onResetFilters,
  onRefresh,
  onOpenCreate,
  onViewRole,
  onEditRole,
  onDeleteRole,
  currentRoleId,
  canCreate = true,
  canView = true,
  canUpdate = true,
  canDelete = true,
  children,
}: RoleListingViewProps) {
  const hasRoles = roles.length > 0;
  const trimmedSearch = (searchQuery ?? "").trim();

  return (
    <DashboardLayout>
      {/* ── Page header ─────────────────────────────────── */}
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <Shield className="h-6 w-6" />
          </div>
          <div>
            <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Rôles &amp; permissions / Gestion
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Gestion des rôles et permissions
            </h1>
            <p className="mt-1 max-w-2xl text-muted-foreground">
              Gérez les rôles de votre organisation et attribuez à chacun les
              permissions adaptées à ses responsabilités.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={onRefresh}
            variant="outline"
            disabled={isLoading}
            className="h-10 gap-2 border-border shadow-sm"
          >
            <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
            Actualiser
          </Button>
          {canCreate && (
            <Button
              onClick={onOpenCreate}
              className="h-10 gap-2 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Ajouter un rôle
            </Button>
          )}
        </div>
      </div>

      {/* ── Search toolbar ──────────────────────────────── */}
      <div className="mb-6 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-md sm:flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Rechercher un rôle par nom"
                value={searchQuery}
                onChange={(e) => onSearchInputChange(e.target.value)}
                disabled={isLoading}
                className="h-10 border-input bg-background pl-9 pr-9 shadow-sm focus-visible:ring-1"
              />
              {isLoading ? (
                <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
              ) : searchQuery ? (
                <button
                  type="button"
                  onClick={onClearSearch}
                  aria-label="Effacer la recherche"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-muted/40 px-3 py-1.5 text-xs font-medium text-muted-foreground">
            <Shield className="h-3.5 w-3.5 text-primary" />
            {total} rôle{total !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-6">
          <StatusBanner
            variant="danger"
            title="Erreur"
            description={error}
            className="relative mb-4"
          />
        </div>
      )}

      {/* Filtered List Indicator */}
      {isFiltered && (
        <div className="mb-6 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-sm text-primary">
              <Filter className="h-4 w-4" />
              <span className="font-medium">Liste filtrée</span>
              <span className="text-foreground/70">
                — {total} rôle{total !== 1 ? "s" : ""} trouvé
                {total !== 1 ? "s" : ""}
              </span>
              {trimmedSearch && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-background py-1 pl-2.5 pr-1 text-xs font-medium text-foreground shadow-sm">
                  <span className="text-muted-foreground">Nom :</span>
                  {trimmedSearch}
                  <button
                    type="button"
                    onClick={onClearSearch}
                    aria-label="Retirer le filtre Nom"
                    className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              className="h-8 gap-1.5 self-start text-xs text-primary hover:bg-primary/10 sm:self-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Réinitialiser
            </Button>
          </div>
        </div>
      )}

      {/* ── Roles Table ─────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        {isLoading && roles.length > 0 && (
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
                    <Lock className="h-4 w-4 text-primary" />
                    <span className="text-xs uppercase tracking-wider">
                      Nom du rôle
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <List className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Permissions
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
              {isLoading && roles.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        Chargement des rôles...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : !hasRoles ? (
                <tr>
                  <td colSpan={3} className="px-6 py-14 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <Shield className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-medium text-foreground">
                        Aucun rôle trouvé
                      </p>
                      <p className="max-w-sm text-xs text-muted-foreground">
                        {isFiltered
                          ? "Aucun rôle ne correspond à votre recherche actuelle."
                          : "Aucun rôle enregistré pour le moment. Créez un rôle pour commencer."}
                      </p>
                      {isFiltered ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={onResetFilters}
                          className="mt-2 gap-2"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Réinitialiser la recherche
                        </Button>
                      ) : canCreate ? (
                        <Button
                          size="sm"
                          onClick={onOpenCreate}
                          className="mt-2 gap-2"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Ajouter un rôle
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ) : (
                roles.map((role) => (
                  <tr
                    key={role.id}
                    className="border-b border-border/50 transition-colors hover:bg-muted/50"
                  >
                    <td className="px-6 py-4 align-middle">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
                          <Shield className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate font-medium text-foreground">
                              {role.name}
                            </span>
                            {currentRoleId === role.id && (
                              <Badge variant="secondary" className="text-xs">
                                Votre rôle
                              </Badge>
                            )}
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            Rôle #{role.id}
                            {role.createdAt
                              ? ` · créé le ${formatDate(role.createdAt)}`
                              : ""}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4 align-middle">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                        <List className="h-3 w-3" />
                        {role.permissions?.length || 0} permission(s)
                      </span>
                    </td>

                    <td className="px-6 py-4 text-right align-middle">
                      <div className="flex items-center justify-end gap-1">
                        {canView && onViewRole && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onViewRole(role)}
                            title="Voir les détails du rôle"
                            className="h-8 w-8 p-0 text-muted-foreground hover:bg-primary/10 hover:text-primary"
                          >
                            <Eye className="h-4 w-4" />
                            <span className="sr-only">Voir détails</span>
                          </Button>
                        )}
                        {currentRoleId !== role.id && canUpdate && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onEditRole(role)}
                            title="Modifier le rôle"
                            className="h-8 w-8 p-0 text-muted-foreground hover:bg-primary/10 hover:text-primary"
                          >
                            <Pencil className="h-4 w-4" />
                            <span className="sr-only">Modifier</span>
                          </Button>
                        )}
                        {currentRoleId !== role.id && canDelete && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onDeleteRole(role)}
                            title="Supprimer le rôle"
                            className="h-8 w-8 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                            <span className="sr-only">Supprimer</span>
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {children}
    </DashboardLayout>
  );
}
