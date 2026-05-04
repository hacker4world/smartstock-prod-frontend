import { UnitModel } from "@/models/Unit.model";
import { useState } from "react";
import { toast } from "sonner";

export function useUnits() {
  const [selectedUnit, setSelectedUnit] = useState<UnitModel>();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  const handleConfirmDeleteUnit = () => {
    toast("Unité supprimée");
  };

  return {
    selectedUnit,
    setSelectedUnit,
    showCreateModal,
    setShowCreateModal,
    showDeleteModal,
    setShowDeleteModal,
    showDetailsModal,
    setShowDetailsModal,
    handleConfirmDeleteUnit,
  };
}
