import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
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
import { Loader2 } from "lucide-react";
import { RoleListingView } from "@/components/roles/RoleListingView";
import { getAllRoles, deleteRole } from "@/services/role.service";
import { RoleResponse } from "@/models/Role.model";
import { PermissionName } from "@/models/permissions.enum";
import { useAuthStore } from "@/store/authStore";

export function Permissions() {
  const navigate = useNavigate();
  const currentRole = useAuthStore((state) => state.role);
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canCreateRole = permissionSet.has(PermissionName.CREATE_ROLE);
  const canViewRole = permissionSet.has(PermissionName.VIEW_ROLE);
  const canUpdateRole = permissionSet.has(PermissionName.UPDATE_ROLE);
  const canDeleteRole = permissionSet.has(PermissionName.DELETE_ROLE);
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // États pour la suppression
  const [roleToDelete, setRoleToDelete] = useState<RoleResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchRoles = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getAllRoles();
      setRoles(response.data || []);
    } catch (error) {
      console.error("Erreur lors de la récupération des rôles:", error);
      setError("Impossible de charger la liste des rôles pour le moment.");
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

  const handleViewRole = (role: RoleResponse) => {
    navigate(`/permissions/${role.id}`);
  };

  const handleEditRole = (role: RoleResponse) => {
    navigate(`/permissions/${role.id}?tab=modify`);
  };

  const handleClearSearch = () => setSearchQuery("");

  return (
    <RoleListingView
      roles={filteredRoles}
      total={filteredRoles.length}
      isLoading={isLoading}
      error={error}
      isFiltered={searchQuery.trim().length > 0}
      searchQuery={searchQuery}
      onSearchInputChange={setSearchQuery}
      onClearSearch={handleClearSearch}
      onResetFilters={handleClearSearch}
      onRefresh={fetchRoles}
      onOpenCreate={() => navigate("/permissions/create")}
      onViewRole={handleViewRole}
      onEditRole={handleEditRole}
      onDeleteRole={setRoleToDelete}
      currentRoleId={currentRole?.id}
      canCreate={canCreateRole}
      canView={canViewRole}
      canUpdate={canUpdateRole}
      canDelete={canDeleteRole}
    >
      {/* Delete Confirmation Modal */}
      <AlertDialog
        open={!!roleToDelete}
        onOpenChange={(open) => {
          if (!open) setRoleToDelete(null);
        }}
      >
        <AlertDialogContent className="rounded-2xl">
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
    </RoleListingView>
  );
}
