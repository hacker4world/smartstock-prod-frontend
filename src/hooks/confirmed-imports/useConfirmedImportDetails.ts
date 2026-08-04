import { useState, useCallback } from "react";
import { ImportResponse } from "@/models/import-export.dtos";
import { deleteImport } from "@/services/import-export.service";
import { useConfirmedImportStore } from "@/store/confirmedImportsStore";
import { toast } from "sonner";
import axios from "axios";

export type ConfirmedImportDetailsTab = "basic" | "products" | "documents";

interface UseConfirmedImportDetailsReturn {
  activeTab: ConfirmedImportDetailsTab;
  setActiveTab: (tab: ConfirmedImportDetailsTab) => void;
  isDeleting: boolean;
  error: string | null;
  showDeleteModal: boolean;
  setShowDeleteModal: (open: boolean) => void;
  handleDelete: () => Promise<void>;
  handleOpenDeleteModal: () => void;
  handleConfirmDelete: () => Promise<void>;
  reset: () => void;
}

export function useConfirmedImportDetails(
  importId: number,
  onClose: () => void,
): UseConfirmedImportDetailsReturn {
  const [activeTab, setActiveTab] =
    useState<ConfirmedImportDetailsTab>("basic");
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const handleOpenDeleteModal = useCallback(() => {
    setShowDeleteModal(true);
  }, []);

  const handleDelete = useCallback(async () => {
    setIsDeleting(true);
    setError(null);

    try {
      await deleteImport(importId);
      useConfirmedImportStore.getState().removeImport(importId);
      toast.success("Entrée supprimée avec succès");
      onClose();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setError(apiMessage || "Erreur lors de la suppression de l'entrée");
        } else {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setError("Erreur lors de la suppression de l'entrée");
      }
    } finally {
      setIsDeleting(false);
    }
  }, [importId, onClose]);

  const handleConfirmDelete = useCallback(async () => {
    await handleDelete();
    setShowDeleteModal(false);
  }, [handleDelete]);

  const reset = useCallback(() => {
    setActiveTab("basic");
    setError(null);
    setIsDeleting(false);
    setShowDeleteModal(false);
  }, []);

  return {
    activeTab,
    setActiveTab,
    isDeleting,
    error,
    showDeleteModal,
    setShowDeleteModal,
    handleDelete,
    handleOpenDeleteModal,
    handleConfirmDelete,
    reset,
  };
}
