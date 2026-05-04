import { WarehouseModel } from "@/models/Warehouse.model";
import { useState } from "react";
import { toast } from "sonner";

export function useWarehouses() {
  const [selectedWarehouse, setSelectedWarehouse] = useState<WarehouseModel>();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  const handleConfirmDeleteWarehouse = () => {
    toast("Dépôt supprimé");
  };

  return {
    selectedWarehouse,
    setSelectedWarehouse,
    showCreateModal,
    setShowCreateModal,
    showDeleteModal,
    setShowDeleteModal,
    showDetailsModal,
    setShowDetailsModal,
    handleConfirmDeleteWarehouse,
  };
}
