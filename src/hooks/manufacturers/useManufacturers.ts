import { ManufacturerModel } from "@/models/Manufacturer.model";
import { useState } from "react";
import { toast } from "sonner";

export function useManufacturers() {
  const [selectedManufacturer, setSelectedManufacturer] =
    useState<ManufacturerModel>();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [filterModal, setFilterModal] = useState(false);

  const handleConfirmDeleteManufacturer = () => {
    toast("Fabricant supprimé");
  };

  return {
    selectedManufacturer,
    setSelectedManufacturer,
    showCreateModal,
    setShowCreateModal,
    showDeleteModal,
    setShowDeleteModal,
    showDetailsModal,
    setShowDetailsModal,
    filterModal,
    setFilterModal,
    handleConfirmDeleteManufacturer,
  };
}
