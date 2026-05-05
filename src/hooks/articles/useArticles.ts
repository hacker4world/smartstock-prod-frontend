// /src/hooks/articles/useArticles.ts
import { ArticleModel } from "@/models/Article.model";
import { useState } from "react";
import { toast } from "sonner";

export function useArticles() {
  const [selectedArticle, setSelectedArticle] = useState<ArticleModel>();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [filterModal, setFilterModal] = useState(false);

  const handleConfirmDeleteArticle = () => {
    toast("Produit supprimé");
  };

  return {
    selectedArticle,
    setSelectedArticle,
    showCreateModal,
    setShowCreateModal,
    showDeleteModal,
    setShowDeleteModal,
    showDetailsModal,
    setShowDetailsModal,
    filterModal,
    setFilterModal,
    handleConfirmDeleteArticle,
  };
}
