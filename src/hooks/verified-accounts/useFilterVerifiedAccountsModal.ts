import { useState, useEffect, useCallback } from "react";
import { useVerifiedAccountStore } from "@/store/verifiedAccountStore";
import { getAllRoles } from "@/services/role.service";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import { toast } from "sonner";
import axios from "axios";

interface UseFilterVerifiedAccountsModalReturn {
  /** Local input value for the firstname filter */
  firstnameInput: string;
  /** Setter for the local firstname input */
  setFirstnameInput: (value: string) => void;
  /** Local input value for the lastname filter */
  lastnameInput: string;
  /** Setter for the local lastname input */
  setLastnameInput: (value: string) => void;
  /** Local input value for the username filter */
  usernameInput: string;
  /** Setter for the local username input */
  setUsernameInput: (value: string) => void;
  /** Local input value for the role filter (role ID) */
  roleInput: number | null;
  /** Setter for the local role input */
  setRoleInput: (value: number | null) => void;

  /** Role dropdown options (fetched dynamically) */
  roleOptions: IconSelectOption[];
  /** Whether roles are loading */
  loadingRoles: boolean;
  /** Roles error message (or null) */
  rolesError: string | null;

  /** Whether the filter operation is loading */
  isLoading: boolean;
  /** Error message to display in the modal (or null) */
  error: string | null;
  /** Applies the filters and closes the modal */
  handleApply: () => Promise<void>;
  /** Resets the filters and closes the modal */
  handleReset: () => Promise<void>;
  /** Clears the local error */
  clearError: () => void;
}

export function useFilterVerifiedAccountsModal(
  onClose: () => void,
): UseFilterVerifiedAccountsModalReturn {
  const {
    firstnameFilter,
    lastnameFilter,
    usernameFilter,
    roleFilter,
    applyFilters,
    clearFilters,
  } = useVerifiedAccountStore();

  const [firstnameInput, setFirstnameInput] = useState(firstnameFilter);
  const [lastnameInput, setLastnameInput] = useState(lastnameFilter);
  const [usernameInput, setUsernameInput] = useState(usernameFilter);
  const [roleInput, setRoleInput] = useState<number | null>(roleFilter);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // ── Role dropdown state ────────────────────────────────
  const [roleOptions, setRoleOptions] = useState<IconSelectOption[]>([]);
  const [loadingRoles, setLoadingRoles] = useState(false);
  const [rolesError, setRolesError] = useState<string | null>(null);

  // ── Load roles on mount ────────────────────────────────
  useEffect(() => {
    loadRoles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadRoles = async () => {
    setLoadingRoles(true);
    setRolesError(null);

    try {
      const response = await getAllRoles();
      const roles = response.data;
      setRoleOptions(roles.map((r) => ({ value: r.id, label: r.name })));
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setRolesError(apiMessage || "Erreur lors du chargement des rôles");
        } else {
          setRolesError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setRolesError("Erreur lors du chargement des rôles");
      }
    } finally {
      setLoadingRoles(false);
    }
  };

  const handleApply = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Set the filters in the store
      useVerifiedAccountStore.getState().setFirstnameFilter(firstnameInput);
      useVerifiedAccountStore.getState().setLastnameFilter(lastnameInput);
      useVerifiedAccountStore.getState().setUsernameFilter(usernameInput);
      useVerifiedAccountStore.getState().setRoleFilter(roleInput);
      // Apply filters (combines searchQuery + all filter fields)
      await useVerifiedAccountStore.getState().applyFilters();
      toast("Filtres appliqués avec succès");
      onClose();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response?.data?.message) {
          setError(err.response.data.message);
        } else if (!err.response) {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        } else {
          setError("Erreur lors de l'application des filtres");
        }
      } else {
        setError("Erreur lors de l'application des filtres");
      }
    } finally {
      setIsLoading(false);
    }
  }, [firstnameInput, lastnameInput, usernameInput, roleInput, onClose]);

  const handleReset = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setFirstnameInput("");
    setLastnameInput("");
    setUsernameInput("");
    setRoleInput(null);

    try {
      await clearFilters();
      toast("Filtres réinitialisés avec succès");
      onClose();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response?.data?.message) {
          setError(err.response.data.message);
        } else if (!err.response) {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        } else {
          setError("Erreur lors de la réinitialisation des filtres");
        }
      } else {
        setError("Erreur lors de la réinitialisation des filtres");
      }
    } finally {
      setIsLoading(false);
    }
  }, [onClose, clearFilters]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    firstnameInput,
    setFirstnameInput,
    lastnameInput,
    setLastnameInput,
    usernameInput,
    setUsernameInput,
    roleInput,
    setRoleInput,
    roleOptions,
    loadingRoles,
    rolesError,
    isLoading,
    error,
    handleApply,
    handleReset,
    clearError,
  };
}
