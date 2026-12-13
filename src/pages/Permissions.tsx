import { useState, useEffect, useCallback } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  List,
  Lock,
  Plus,
  Search,
  Loader2,
  Pencil,
  Trash2,
} from "lucide-react";
import { CreateRoleModal } from "@/components/modals/roles/CreateRoleModal";
import { UpdateRoleModal } from "@/components/modals/roles/UpdateRoleModal"; // <-- Import ajouté
import { getAllRoles, deleteRole } from "@/services/role.service";
import { RoleResponse } from "@/models/Role.model";
import { useAuthStore } from "@/store/authStore";

export function Permissions() {
  const currentRole = useAuthStore((state) => state.role);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // États pour la suppression
  const [roleToDelete, setRoleToDelete] = useState<RoleResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // États pour la modification
  const [roleToUpdate, setRoleToUpdate] = useState<RoleResponse | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  const fetchRoles = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await getAllRoles();
      setRoles(response.data || []);
    } catch (error) {
      console.error("Erreur lors de la récupération des rôles:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  const filteredRoles = roles
    .filter((role) =>
      role.name.toLowerCase().includes(searchQuery.toLowerCase()),
    )
    .sort((a, b) => {
      if (a.id === currentRole?.id) return -1;
      if (b.id === currentRole?.id) return 1;
      return 0;
    });

  const handleConfirmDelete = async () => {
    if (!roleToDelete) return;

    setIsDeleting(true);
    try {
      await deleteRole(roleToDelete.id);
      await fetchRoles();
      setRoleToDelete(null);
    } catch (error) {
      console.error("Erreur lors de la suppression du rôle:", error);
    } finally {
      setIsDeleting(false);
    }
  };

  // Ouvrir la modale de modification
  const handleEditClick = (role: RoleResponse) => {
    setRoleToUpdate(role);
    setShowUpdateModal(true);
  };

  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Management des roles et permissions
          </h1>
          <p className="text-muted-foreground mt-1">
            Gérez les permissions du chaque role
          </p>
        </div>
      </div>

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher roles par nom"
            className="pl-10 h-10 bg-background border-input shadow-sm focus-visible:ring-1"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setShowCreateModal(true)}
            className="gap-2 h-10 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Ajouter un role
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full caption-bottom text-sm">
          <thead className="[&_tr]:border-b">
            <tr className="border-b border-border/50 bg-muted/30 transition-colors hover:bg-muted/40">
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Nom du role
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <List className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">
                    Permissions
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
                <td
                  colSpan={3}
                  className="py-10 text-center text-muted-foreground"
                >
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    <span>Chargement des rôles...</span>
                  </div>
                </td>
              </tr>
            ) : filteredRoles.length === 0 ? (
              <tr>
                <td
                  colSpan={3}
                  className="py-10 text-center text-muted-foreground"
                >
                  Aucun rôle trouvé.
                </td>
              </tr>
            ) : (
              filteredRoles.map((role) => (
                <tr
                  key={role.id}
                  className="border-b border-border/50 transition-colors hover:bg-muted/30"
                >
                  <td className="p-6 align-middle">
                    <div className="flex items-center gap-2 font-medium text-foreground">
                      <span>{role.name}</span>
                      {currentRole?.id === role.id && (
                        <Badge variant="secondary" className="text-xs">
                          Votre rôle
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td className="p-6 align-middle">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
                        {role.permissions?.length || 0} permission(s)
                      </span>
                    </div>
                  </td>
                  <td className="p-6 text-right align-middle">
                    {/* No actions on your own role row. */}
                    {currentRole?.id !== role.id && (
                      <div className="flex justify-end gap-2">
                        {/* Bouton Modifier */}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          onClick={() => handleEditClick(role)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>

                        {/* Bouton Supprimer */}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          onClick={() => setRoleToDelete(role)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create Role Modal */}
      <CreateRoleModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
        onRoleCreated={fetchRoles}
      />

      {/* Update Role Modal */}
      <UpdateRoleModal
        open={showUpdateModal}
        onOpenChange={setShowUpdateModal}
        role={roleToUpdate}
        onRoleUpdated={fetchRoles}
      />

      {/* Delete Confirmation Modal */}
      <AlertDialog
        open={!!roleToDelete}
        onOpenChange={(open) => {
          if (!open) setRoleToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer le rôle ?</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer le rôle{" "}
              <span className="font-semibold text-foreground">
                {roleToDelete?.name}
              </span>{" "}
              ? Cette action est irréversible et supprimera toutes les
              permissions associées.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting} className="mt-0">
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Suppression...
                </>
              ) : (
                "Supprimer définitivement"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
