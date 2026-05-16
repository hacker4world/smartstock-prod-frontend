import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ArrowUpDown,
  Calendar,
  Filter,
  Loader2,
  MessageSquare,
  Package,
  Plus,
  Search,
  Trash2,
  User,
  Eye,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export function PendingExports() {
  // UI-only placeholder state
  const isLoading = false;
  const hasExports = false;
  const error = null;
  const isFiltered = false;
  const exports: any[] = [];

  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Management des sorties en attentes
          </h1>
          <p className="text-muted-foreground mt-1">
            Gérez les sorties en attentes enregistrées
          </p>
        </div>
      </div>

      {/* Search & Actions Bar */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher par observation..."
            className="pl-10 h-10 bg-background border-input shadow-sm focus-visible:ring-1"
          />
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="gap-2 border-border h-10 shadow-sm"
          >
            <Filter className="h-4 w-4" />
            Filtres avancés
          </Button>
          <Button className="gap-2 h-10 shadow-sm">
            <Plus className="h-4 w-4" />
            Ajouter Sortie
          </Button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-6">
          <StatusBanner
            variant="danger"
            title="Erreur"
            description={error}
            className="mb-4 relative"
          />
        </div>
      )}

      {/* Filtered List Indicator */}
      {isFiltered && (
        <div className="mb-4 flex items-center justify-between rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
          <p className="text-sm text-primary">
            Liste filtrée — {exports.length} sortie
            {exports.length !== 1 ? "s" : ""} trouvée
            {exports.length !== 1 ? "s" : ""}
          </p>
          <Button variant="ghost" size="sm" className="h-8 text-xs">
            Réinitialiser
          </Button>
        </div>
      )}

      {/* Exports Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full caption-bottom text-sm">
          <thead className="[&_tr]:border-b">
            <tr className="border-b border-border/50 bg-muted/30 transition-colors hover:bg-muted/40">
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Magasinier
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">Date</span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <ArrowUpDown className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">
                    Type sortie
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">
                    Produits
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">
                    Observation
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                <span className="uppercase text-xs tracking-wider">
                  Actions
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="[&_tr:last-child]:border-0">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Chargement des sorties en attente...
                    </p>
                  </div>
                </td>
              </tr>
            ) : !hasExports ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Package className="h-8 w-8 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">
                      Aucune sortie en attente trouvée
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              exports.map((exp: any) => (
                <tr
                  key={exp.id}
                  className="border-b border-border/50 transition-colors hover:bg-muted/50"
                >
                  <td className="px-6 py-4 align-middle">
                    <span className="font-medium text-foreground">
                      {exp.magasinier || "—"}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <span className="text-foreground/80">
                      {exp.date || "—"}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <span className="text-foreground/80">
                      {exp.typeSortie || "—"}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <span className="text-foreground/80">
                      {exp.produits ?? 0} produit
                      {(exp.produits ?? 0) !== 1 ? "s" : ""}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <span className="text-foreground/80 max-w-[200px] truncate block">
                      {exp.observation || "—"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right align-middle">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                      >
                        <span className="sr-only">Voir les détails</span>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      >
                        <span className="sr-only">Supprimer</span>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {hasExports && (
        <div className="mt-6 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page 1 sur 1 — {exports.length} sortie
            {exports.length !== 1 ? "s" : ""} au total
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled className="gap-1">
              <ChevronLeft className="h-4 w-4" />
              Précédent
            </Button>
            <Button variant="outline" size="sm" disabled className="gap-1">
              Suivant
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
