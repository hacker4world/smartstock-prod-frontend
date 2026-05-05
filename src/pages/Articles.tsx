// /src/pages/Articles.tsx
import { StatCard } from "@/components/dashboard/StatCard";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { CreateProductModal } from "@/components/modals/articles/CreateProductModal";
import { ProductDetailsModal } from "@/components/modals/articles/ProductDetailsModal";
import { FilterProductsModal } from "@/components/modals/articles/FilterProductsModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useArticles } from "@/hooks/articles/useArticles";
import { ArticleModel } from "@/models/Article.model";
import {
  Badge,
  Eye,
  Filter,
  Package,
  PackageMinus,
  PackageX,
  Plus,
  Search,
  Trash2,
  User,
} from "lucide-react";

const articles: ArticleModel[] = [
  {
    id: 1,
    name: "Résistance 220Ω",
    currentStock: 150,
    averagePrice: 0.35,
    warehouseId: 1,
    warehouseName: "Entrepôt Principal",
    unitId: 1,
    unitName: "Pièce",
    categoryId: 1,
    categoryName: "Résistances",
  },
  {
    id: 2,
    name: "Condensateur 100µF",
    currentStock: 3,
    averagePrice: 1.2,
    warehouseId: 1,
    warehouseName: "Entrepôt Principal",
    unitId: 1,
    unitName: "Pièce",
    categoryId: 2,
    categoryName: "Condensateurs",
  },
  {
    id: 3,
    name: "PCB Simple Face",
    currentStock: 0,
    averagePrice: 5.5,
    warehouseId: 2,
    warehouseName: "Entrepôt Secondaire",
    unitId: 1,
    unitName: "Pièce",
    categoryId: 3,
    categoryName: "PCB simples",
  },
];

export const Products = () => {
  const {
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
  } = useArticles();

  const totalArticles = articles.length;
  const limitedStockArticles = articles.filter(
    (a) => a.currentStock > 0 && a.currentStock <= 5,
  ).length;
  const outOfStockArticles = articles.filter(
    (a) => a.currentStock === 0,
  ).length;

  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Management des produits
          </h1>
          <p className="text-muted-foreground mt-1">
            Gérez les produits enregistrés
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mb-8">
        <StatCard
          title="Produits totaux"
          value={totalArticles.toString()}
          icon={Package}
          delay={0}
        />
        <StatCard
          title="Produits à quantité limitée"
          value={limitedStockArticles.toString()}
          icon={PackageMinus}
          delay={0}
        />
        <StatCard
          title="Produits épuisés"
          value={outOfStockArticles.toString()}
          icon={PackageX}
          delay={0}
        />
      </div>

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher produits par nom"
            className="pl-10 h-10 bg-background border-input shadow-sm focus-visible:ring-1"
          />
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setFilterModal(true)}
            variant="outline"
            className="gap-2 border-border h-10 shadow-sm"
          >
            <Filter className="h-4 w-4" />
            Filtres avancés
          </Button>
          <Button
            onClick={() => setShowCreateModal(true)}
            className="gap-2 h-10 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Ajouter un produit
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full caption-bottom text-sm">
          <thead className="[&_tr]:border-b">
            <tr className="border-b border-border/50 bg-muted/30 transition-colors hover:bg-muted/40">
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">Nom</span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Badge className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Stock actuel
                  </span>
                </div>
              </th>

              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Badge className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Prix moyen
                  </span>
                </div>
              </th>

              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Badge className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Dépôt
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Badge className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Unité
                  </span>
                </div>
              </th>

              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Badge className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Catégorie
                  </span>
                </div>
              </th>

              <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                <span className="uppercase text-xs tracking-wider">
                  Actions
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="[&_tr:last-child]:border-0">
            {articles.map((article) => (
              <tr
                key={article.id}
                className="border-b border-border/50 transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
              >
                <td className="px-6 py-4 align-middle">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-sm ring-1 ring-primary/20">
                      <Package className="h-4 w-4" />
                    </div>
                    <span className="font-medium text-foreground">
                      {article.name}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 align-middle">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      article.currentStock === 0
                        ? "bg-red-100 text-red-700"
                        : article.currentStock <= 5
                          ? "bg-amber-100 text-amber-700"
                          : "bg-green-100 text-green-700"
                    }`}
                  >
                    {article.currentStock}
                  </span>
                </td>
                <td className="px-6 py-4 align-middle text-foreground/80">
                  {article.averagePrice.toFixed(2)} TND
                </td>
                <td className="px-6 py-4 align-middle text-foreground/80">
                  {article.warehouseName}
                </td>
                <td className="px-6 py-4 align-middle text-foreground/80">
                  {article.unitName}
                </td>
                <td className="px-6 py-4 align-middle text-foreground/80">
                  {article.categoryName}
                </td>
                <td className="px-6 py-4 text-right align-middle">
                  <div className="flex items-center justify-end gap-2">
                    {/* View Button */}
                    <Button
                      onClick={() => {
                        setSelectedArticle(article);
                        setShowDetailsModal(true);
                      }}
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                    >
                      <span className="sr-only">Voir détails</span>
                      <Eye className="h-4 w-4" />
                    </Button>

                    {/* Delete Button */}
                    <Button
                      onClick={() => {
                        setSelectedArticle(article);
                        setShowDeleteModal(true);
                      }}
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    >
                      <span className="sr-only">Supprimer</span>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create Product Modal */}
      <CreateProductModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
      />

      {/* Details/Update Product Modal */}
      <ProductDetailsModal
        open={showDetailsModal}
        onOpenChange={() => setShowDetailsModal(false)}
        article={selectedArticle ?? null}
      />

      {/* Filter Products Modal */}
      <FilterProductsModal
        open={filterModal}
        onOpenChange={() => setFilterModal(false)}
      />

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        title="Supprimer le produit"
        description="Voulez-vous vraiment supprimer ce produit ? Cette action est irréversible."
        onOpenChange={setShowDeleteModal}
        onConfirm={() => {
          handleConfirmDeleteArticle();
        }}
        open={showDeleteModal}
      />
    </DashboardLayout>
  );
};
