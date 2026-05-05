import { SubfamilyModel } from "@/models/Subfamily.model";
import { useState } from "react";
import { toast } from "sonner";

export function useSubfamilies() {
  const [selectedSubfamily, setSelectedSubfamily] = useState<SubfamilyModel>();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [filterModal, setFilterModal] = useState(false);

  const handleConfirmDeleteSubfamily = () => {
    toast("Sous-famille supprimée");
  };

  return {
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
  };
}
