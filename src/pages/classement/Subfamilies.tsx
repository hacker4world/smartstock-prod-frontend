import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { CreateSubfamilyModal } from "@/components/modals/subfamilies/CreateSubfamilyModal";
import { FilterSubfamiliesModal } from "@/components/modals/subfamilies/FilterSubfamiliesModal";
import { SubfamilyDetailsModal } from "@/components/modals/subfamilies/SubfamilyDetailsModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSubfamilies } from "@/hooks/subfamilies/useSubfamilies";
import { SubfamilyModel } from "@/models/Subfamily.model";
import {
  Eye,
  Filter,
  FolderTree,
  Layers,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

const subfamilies: SubfamilyModel[] = [
  {
    id: 1,
    name: "Composants électroniques",
    familyId: 1,
    familyName: "Électronique",
  },
  {
    id: 2,
    name: "Circuits imprimés",
    familyId: 1,
    familyName: "Électronique",
  },
  {
    id: 3,
    name: "Pièces moteur",
    familyId: 2,
    familyName: "Mécanique",
  },
  {
    id: 4,
    name: "Vannes hydrauliques",
    familyId: 3,
    familyName: "Hydraulique",
  },
  {
    id: 5,
    name: "Vérins pneumatiques",
    familyId: 4,
    familyName: "Pneumatique",
  },
];

export function Subfamilies() {
  const {
    selectedSubfamily,
    setSelectedSubfamily,
    showCreateModal,
    setShowCreateModal,
    showDeleteModal,
    setShowDeleteModal,
    showDetailsModal,
    setShowDetailsModal,
    filterModal,
    setFilterModal,
    handleConfirmDeleteSubfamily,
  } = useSubfamilies();

  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Management des sous-familles
          </h1>
          <p className="text-muted-foreground mt-1">
            Gérez les sous-familles d'articles enregistrées
          </p>
        </div>
      </div>

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher sous-familles par nom"
            className="pl-10 h-10 bg-background border-input shadow-sm focus-visible:ring-1"
          />
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setFilterModal(true)}
            variant="outline"
            className="gap-2 border-border h-10 shadow-sm"
          >
            <Filter className="h-4 w-4" />
            Filtres avancés
          </Button>
          <Button
            onClick={() => setShowCreateModal(true)}
            className="gap-2 h-10 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Ajouter une sous-famille
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full caption-bottom text-sm">
          <thead className="[&_tr]:border-b">
            <tr className="border-b border-border/50 bg-muted/30 transition-colors hover:bg-muted/40">
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <FolderTree className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">Nom</span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">
                    Famille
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
            {subfamilies.map((subfamily) => (
              <tr
                key={subfamily.id}
                className="border-b border-border/50 transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
              >
                <td className="px-6 py-4 align-middle">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-sm ring-1 ring-primary/20">
                      <FolderTree className="h-4 w-4" />
                    </div>
                    <span className="font-medium text-foreground">
                      {subfamily.name}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 align-middle">
                  <div className="flex items-center gap-2 text-foreground/80">
                    <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                    {subfamily.familyName}
                  </div>
                </td>
                <td className="px-6 py-4 text-right align-middle">
                  <div className="flex items-center justify-end gap-2">
                    {/* View Button */}
                    <Button
                      onClick={() => {
                        setSelectedSubfamily(subfamily);
                        setShowDetailsModal(true);
                      }}
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                    >
                      <span className="sr-only">Voir détails</span>
                      <Eye className="h-4 w-4" />
                    </Button>

                    {/* Delete Button */}
                    <Button
                      onClick={() => {
                        setSelectedSubfamily(subfamily);
                        setShowDeleteModal(true);
                      }}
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
            ))}
          </tbody>
        </table>
      </div>

      {/* Create Subfamily Modal */}
      <CreateSubfamilyModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
      />

      {/* Details/Update Subfamily Modal */}
      <SubfamilyDetailsModal
        open={showDetailsModal}
        onOpenChange={() => setShowDetailsModal(false)}
        subfamily={selectedSubfamily ?? null}
      />

      {/* Filter Subfamily Modal */}
      <FilterSubfamiliesModal
        open={filterModal}
        onOpenChange={() => setFilterModal(false)}
      />

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        title="Supprimer la sous-famille"
        description="Voulez-vous vraiment supprimer cette sous-famille ? Cette action est irréversible."
        onOpenChange={setShowDeleteModal}
        onConfirm={() => {
          handleConfirmDeleteSubfamily();
        }}
        open={showDeleteModal}
      />
    </DashboardLayout>
  );
}
