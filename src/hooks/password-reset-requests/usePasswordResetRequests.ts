import { useCallback, useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import type { PasswordResetRequest } from "@/models/PasswordResetRequest.model";
import {
  changePasswordWithRequest,
  denyPasswordResetRequest,
  listPasswordResetRequests,
} from "@/services/password-reset.service";

function extractErrorMessage(err: unknown, fallback: string): string {
  if (isAxiosError(err)) {
    const message = err.response?.data?.message;
    if (Array.isArray(message)) return message.join(", ");
    if (typeof message === "string" && message.length > 0) return message;
    if (!err.response) {
      return "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.";
    }
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function usePasswordResetRequests() {
  const [requests, setRequests] = useState<PasswordResetRequest[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [lastPage, setLastPage] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [appliedUsername, setAppliedUsername] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedRequest, setSelectedRequest] =
    useState<PasswordResetRequest | null>(null);
  const [showDenyModal, setShowDenyModal] = useState(false);
  const [denyError, setDenyError] = useState<string | null>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await listPasswordResetRequests({
          page,
          username: appliedUsername || undefined,
        });
        if (cancelled) return;
        setRequests(response.data.items);
        setTotal(response.data.total);
        setPage(response.data.page);
        setPageSize(response.data.pageSize);
        setLastPage(response.data.lastPage);
      } catch (err: unknown) {
        if (cancelled) return;
        setError(
          extractErrorMessage(
            err,
            "Erreur lors du chargement des demandes de réinitialisation",
          ),
        );
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [page, appliedUsername, reloadKey]);

  const refresh = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  const handleSearchSubmit = () => {
    const username = searchInput.trim();
    setPage(1);
    setAppliedUsername(username);
    setReloadKey((key) => key + 1);
  };

  const clearSearch = () => {
    setSearchInput("");
    setAppliedUsername("");
    setPage(1);
    setReloadKey((key) => key + 1);
  };

  const handleLoadNextPage = () => {
    if (!lastPage && !isLoading) setPage((current) => current + 1);
  };

  const handleLoadPreviousPage = () => {
    if (page > 1 && !isLoading) setPage((current) => current - 1);
  };

  const handleOpenPasswordModal = (request: PasswordResetRequest) => {
    setSelectedRequest(request);
    setPasswordError(null);
    setShowPasswordModal(true);
  };

  const handleOpenDenyModal = (request: PasswordResetRequest) => {
    setSelectedRequest(request);
    setDenyError(null);
    setShowDenyModal(true);
  };

  const handleConfirmPassword = async (
    newPassword: string,
  ): Promise<boolean> => {
    if (!selectedRequest) return false;
    setPasswordError(null);
    try {
      const response = await changePasswordWithRequest({
        requestId: selectedRequest.id,
        newPassword,
      });
      toast.success(response.message || "Mot de passe modifié avec succès");
      setShowPasswordModal(false);
      setSelectedRequest(null);
      refresh();
      return true;
    } catch (err: unknown) {
      const message = extractErrorMessage(
        err,
        "Erreur lors de la modification du mot de passe",
      );
      setPasswordError(message);
      toast.error(message);
      refresh();
      return false;
    }
  };

  const handleDenyRequest = async (): Promise<boolean> => {
    if (!selectedRequest) return false;
    setDenyError(null);
    try {
      const response = await denyPasswordResetRequest(selectedRequest.id);
      toast.success(response.message || "Demande refusée");
      setShowDenyModal(false);
      setSelectedRequest(null);
      refresh();
      return true;
    } catch (err: unknown) {
      const message = extractErrorMessage(
        err,
        "Erreur lors du refus de la demande",
      );
      setDenyError(message);
      toast.error(message);
      refresh();
      return false;
    }
  };

  return {
    requests,
    total,
    page,
    pageSize,
    lastPage,
    isLoading,
    error,
    isFiltered: appliedUsername.length > 0,
    searchInput,
    setSearchInput,
    handleSearchSubmit,
    clearSearch,
    handleClearSearch: clearSearch,
    appliedUsername,
    handleRefresh: refresh,
    handleLoadNextPage,
    handleLoadPreviousPage,
    selectedRequest,
    setSelectedRequest,
    showDenyModal,
    setShowDenyModal,
    denyError,
    showPasswordModal,
    setShowPasswordModal,
    passwordError,
    handleOpenPasswordModal,
    handleOpenDenyModal,
    handleConfirmPassword,
    handleDenyRequest,
  };
}
