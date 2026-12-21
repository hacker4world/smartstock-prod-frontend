import { useState, useCallback } from "react";
import { toast } from "sonner";
import axios from "axios";
import { PurchaseRequestEntity } from "@/models/purchaseRequest.model";
import {
  confirmPurchaseRequest,
  removePurchaseRequest,
} from "@/services/purchaseRequest.service";
import {
  usePendingPurchaseRequestStore,
  useConfirmedPurchaseRequestStore,
} from "@/store/purchaseRequestsStore";

interface UsePurchaseRequestDetailsReturn {
  isConfirming: boolean;
  isDenying: boolean;
  error: string | null;
  showConfirmModal: boolean;
  setShowConfirmModal: (open: boolean) => void;
  showDenyModal: boolean;
  setShowDenyModal: (open: boolean) => void;
  handleOpenConfirmModal: () => void;
  handleOpenDenyModal: () => void;
  handleConfirm: () => Promise<void>;
  handleDeny: () => Promise<void>;
}

function extractErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    return err.response?.data?.message || err.message || fallback;
  }
  return fallback;
}

export function usePurchaseRequestDetails(
  mode: "pending" | "confirmed",
  requestData: PurchaseRequestEntity | null,
  onClose: () => void,
): UsePurchaseRequestDetailsReturn {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isDenying, setIsDenying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showDenyModal, setShowDenyModal] = useState(false);

  const handleOpenConfirmModal = useCallback(() => setShowConfirmModal(true), []);
  const handleOpenDenyModal = useCallback(() => setShowDenyModal(true), []);

  const handleConfirm = useCallback(async () => {
    if (!requestData) return;
    setIsConfirming(true);
    setError(null);
    try {
      await confirmPurchaseRequest(requestData.id);
      usePendingPurchaseRequestStore.getState().removeRequest(requestData.id);
      setShowConfirmModal(false);
      toast.success("Demande d’achat confirmée avec succès");
      onClose();
    } catch (err) {
      const message = extractErrorMessage(
        err,
        "Erreur lors de la confirmation de la demande d’achat",
      );
      setError(message);
      toast.error(message);
      throw err;
    } finally {
      setIsConfirming(false);
    }
  }, [requestData, onClose]);

  const handleDeny = useCallback(async () => {
    if (!requestData) return;
    setIsDenying(true);
    setError(null);
    try {
      await removePurchaseRequest(requestData.id);
      if (mode === "pending") {
        usePendingPurchaseRequestStore.getState().removeRequest(requestData.id);
      } else {
        useConfirmedPurchaseRequestStore
          .getState()
          .removeRequest(requestData.id);
      }
      setShowDenyModal(false);
      toast.success("Demande d’achat supprimée avec succès");
      onClose();
    } catch (err) {
      const message = extractErrorMessage(
        err,
        "Erreur lors de la suppression de la demande d’achat",
      );
      setError(message);
      toast.error(message);
      throw err;
    } finally {
      setIsDenying(false);
    }
  }, [requestData, mode, onClose]);

  return {
    isConfirming,
    isDenying,
    error,
    showConfirmModal,
    setShowConfirmModal,
    showDenyModal,
    setShowDenyModal,
    handleOpenConfirmModal,
    handleOpenDenyModal,
    handleConfirm,
    handleDeny,
  };
}
