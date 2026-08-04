import { useState, useCallback } from "react";
import { ProductRequestEntity } from "@/models/request.model";
import { confirmRequest, removeRequest } from "@/services/request.service";
import { usePendingRequestStore } from "@/store/pendingRequestsStore";
import { useProductStore } from "@/store/productStore";
import { toast } from "sonner";
import axios from "axios";

interface UsePendingRequestDetailsReturn {
  isConfirming: boolean;
  isDeleting: boolean;
  error: string | null;
  showConfirmModal: boolean;
  setShowConfirmModal: (open: boolean) => void;
  showDeleteModal: boolean;
  setShowDeleteModal: (open: boolean) => void;
  handleConfirm: () => Promise<void>;
  handleOpenConfirmModal: () => void;
  handleDelete: () => Promise<void>;
  handleOpenDeleteModal: () => void;
  handleConfirmDelete: () => Promise<void>;
}

export function usePendingRequestDetails(
  requestData: ProductRequestEntity | null, // ← Accept null
  onClose: () => void,
): UsePendingRequestDetailsReturn {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const handleOpenDeleteModal = useCallback(() => {
    setShowDeleteModal(true);
  }, []);

  const handleOpenConfirmModal = useCallback(() => {
    setShowConfirmModal(true);
  }, []);

  const handleConfirm = useCallback(async () => {
    if (!requestData) return; // ← Guard
    setIsConfirming(true);
    setError(null);

    try {
      await confirmRequest(requestData.id);
      usePendingRequestStore.getState().removeRequest(requestData.id);

      const productState = useProductStore.getState();
      for (const item of requestData.requestItems) {
        const existingArticle = productState.articles.find(
          (a) => a.id === item.product.id,
        );
        if (existingArticle) {
          productState.updateArticle(item.product.id, {
            currentStock: existingArticle.currentStock - item.requestedStock,
          });
        }
      }

      toast.success("Demande confirmée avec succès");
      onClose();
    } catch (err: unknown) {
      // ... error handling same as before
    } finally {
      setIsConfirming(false);
    }
  }, [requestData, onClose]); // ← Depend on the whole object, not nested props

  const handleDelete = useCallback(async () => {
    if (!requestData) return; // ← Guard
    setIsDeleting(true);
    setError(null);

    try {
      await removeRequest(requestData.id);
      usePendingRequestStore.getState().removeRequest(requestData.id);
      toast.success("Demande supprimée avec succès");
      onClose();
    } catch (err: unknown) {
      // ... error handling same as before
    } finally {
      setIsDeleting(false);
    }
  }, [requestData, onClose]); // ← Depend on the whole object

  const handleConfirmDelete = useCallback(async () => {
    await handleDelete();
    setShowDeleteModal(false);
  }, [handleDelete]);

  return {
    isConfirming,
    isDeleting,
    error,
    showConfirmModal,
    setShowConfirmModal,
    showDeleteModal,
    setShowDeleteModal,
    handleConfirm,
    handleOpenConfirmModal,
    handleDelete,
    handleOpenDeleteModal,
    handleConfirmDelete,
  };
}