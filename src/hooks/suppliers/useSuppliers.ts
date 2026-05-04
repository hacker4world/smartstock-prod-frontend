import { SupplierModel } from "@/models/Supplier.model";
import { useState } from "react";
import { toast } from "sonner";

export function useSuppliers() {
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierModel>();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [filterModal, setFilterModal] = useState(false);

  const handleConfirmDeleteSupplier = () => {
    toast("Fournisseur supprimé");
  };

  return {
    selectedSupplier,
    setSelectedSupplier,
    showCreateModal,
    setShowCreateModal,
    showDeleteModal,
    setShowDeleteModal,
    showDetailsModal,
    setShowDetailsModal,
    filterModal,
    setFilterModal,
    handleConfirmDeleteSupplier,
  };
}
