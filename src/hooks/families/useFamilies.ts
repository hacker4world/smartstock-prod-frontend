import { FamilyModel } from "@/models/Family.model";
import { useState } from "react";
import { toast } from "sonner";

export function useFamilies() {
  const [selectedFamily, setSelectedFamily] = useState<FamilyModel>();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  const handleConfirmDeleteFamily = () => {
    toast("Famille supprimée");
  };

  return {
    selectedFamily,
    setSelectedFamily,
    showCreateModal,
    setShowCreateModal,
    showDeleteModal,
    setShowDeleteModal,
    showDetailsModal,
    setShowDetailsModal,
    handleConfirmDeleteFamily,
  };
}
