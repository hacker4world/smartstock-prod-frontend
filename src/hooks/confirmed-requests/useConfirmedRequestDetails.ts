import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ProductRequestEntity } from "@/models/request.model";
import { useConfirmedRequestStore } from "@/store/confirmedRequestsStore";
import { turnRequestIntoExport } from "@/services/request.service";
import { useAuthStore } from "@/store/authStore";
import axios from "axios";

interface UseConfirmedRequestDetailsReturn {
  isConverting: boolean;
  convertError: string | null;
  showConvertModal: boolean;
  setShowConvertModal: (open: boolean) => void;
  openConvertModal: () => void;
  closeConvertModal: () => void;
  handleConvertSubmit: (payload: {
    transporterName: string;
    transporterMatricule: string;
    observation?: string;
    unitPrices: { productId: number; unitPrice: number }[];
  }) => Promise<void>;
}

export function useConfirmedRequestDetails(
  requestData: ProductRequestEntity | null,
): UseConfirmedRequestDetailsReturn {
  const navigate = useNavigate();

  const [showConvertModal, setShowConvertModal] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [convertError, setConvertError] = useState<string | null>(null);

  const openConvertModal = useCallback(() => {
    setConvertError(null);
    setShowConvertModal(true);
  }, []);

  const closeConvertModal = useCallback(() => {
    setShowConvertModal(false);
    setConvertError(null);
  }, []);

  const handleConvertSubmit = useCallback(
    async (payload: {
      transporterName: string;
      transporterMatricule: string;
      observation?: string;
      unitPrices: { productId: number; unitPrice: number }[];
    }) => {
      if (!requestData) return;

      const currentAccountId = useAuthStore.getState().account?.id;
      if (!currentAccountId) {
        toast.error(
          "Compte utilisateur introuvable. Veuillez vous reconnecter.",
        );
        return;
      }

      setIsConverting(true);
      setConvertError(null);

      try {
        await turnRequestIntoExport(requestData.id, {
          ...payload,
          accountId: currentAccountId,
        });
        useConfirmedRequestStore.getState().removeRequest(requestData.id);
        toast.success("Demande convertie en exportation avec succès");
        closeConvertModal();
        navigate("/article-requests/confirmed-requests");
      } catch (err) {
        const message = axios.isAxiosError(err)
          ? err.response?.data?.message || err.message
          : "Erreur lors de la conversion";
        setConvertError(message);
      } finally {
        setIsConverting(false);
      }
    },
    [requestData, closeConvertModal, navigate],
  );

  return {
    isConverting,
    convertError,
    showConvertModal,
    setShowConvertModal,
    openConvertModal,
    closeConvertModal,
    handleConvertSubmit,
  };
}
