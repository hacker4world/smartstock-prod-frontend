import { SiteModel } from "@/models/Site.model";
import { useState } from "react";
import { toast } from "sonner";

export function useSites() {
  const [selectedSite, setSelectedSite] = useState<SiteModel>();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [filterModal, setFilterModal] = useState(false);

  const handleConfirmDeleteSite = () => {
    toast("Chantier supprimé");
  };

  return {
    selectedSite,
    setSelectedSite,
    showCreateModal,
    setShowCreateModal,
    showDeleteModal,
    setShowDeleteModal,
    showDetailsModal,
    setShowDetailsModal,
    filterModal,
    setFilterModal,
    handleConfirmDeleteSite,
  };
}
