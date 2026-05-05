import { CategoryModel } from "@/models/Category.model";
import { useState } from "react";
import { toast } from "sonner";

export function useCategories() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryModel>();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [filterModal, setFilterModal] = useState(false);

  const handleConfirmDeleteCategory = () => {
    toast("Catégorie supprimée");
  };

  return {
    selectedCategory,
    setSelectedCategory,
    showCreateModal,
    setShowCreateModal,
    showDeleteModal,
    setShowDeleteModal,
    showDetailsModal,
    setShowDetailsModal,
    filterModal,
    setFilterModal,
    handleConfirmDeleteCategory,
  };
}
