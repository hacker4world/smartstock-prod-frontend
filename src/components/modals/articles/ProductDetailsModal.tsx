// /src/components/modals/articles/ProductDetailsModal.tsx
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CustomSelect,
  IconSelectOption,
} from "@/components/reusables/CustomSelect";
import { ArticleModel } from "@/models/Product.model.ts";
import { cn } from "@/lib/utils";
import { useState } from "react";
import {
  Building2,
  IdCard,
  List,
  Package,
  Ruler,
  Tag,
  UserRoundPen,
} from "lucide-react";

const warehouses: IconSelectOption[] = [
  { value: "1", label: "Entrepôt Principal" },
  { value: "2", label: "Entrepôt Secondaire" },
];

const units: IconSelectOption[] = [
  { value: "1", label: "Pièce" },
  { value: "2", label: "Kg" },
  { value: "3", label: "Litre" },
  { value: "4", label: "Mètre" },
];

const categories: IconSelectOption[] = [
  { value: "1", label: "Résistances" },
  { value: "2", label: "Condensateurs" },
  { value: "3", label: "PCB simples" },
  { value: "4", label: "Pistons" },
  { value: "5", label: "Vannes de régulation" },
];

interface ProductDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  article: ArticleModel | null;
}

export function ProductDetailsModal({
  open,
  onOpenChange,
  article,
}: ProductDetailsModalProps) {
  const [isEditMode, setIsEditMode] = useState(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">{article?.name}</DialogTitle>
        </DialogHeader>

        {/* Edit Mode Toggle */}
        <div
          className={cn(
            "rounded-lg px-4 py-3 flex items-center justify-between border transition-colors",
            isEditMode
              ? "bg-primary/5 border-primary/20"
              : "bg-muted/50 border-border",
          )}
        >
          <div className="flex items-center gap-3">
            <Switch
              id="edit-mode"
              checked={isEditMode}
              onCheckedChange={setIsEditMode}
              className="data-[state=checked]:bg-primary"
            />
            <Label
              htmlFor="edit-mode"
              className="text-sm font-medium cursor-pointer"
            >
              Mode édition
            </Label>
          </div>
          <span
            className={cn(
              "text-xs font-medium px-2.5 py-1 rounded-md transition-colors",
              isEditMode
                ? "bg-primary/20 text-primary"
                : "bg-secondary text-secondary-foreground",
            )}
          >
            {isEditMode ? "Modification activée" : "Lecture seule"}
          </span>
        </div>

        <Tabs defaultValue="informations" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="informations" className="gap-2">
              <IdCard className="h-4 w-4" />
              Informations du produit
            </TabsTrigger>
            <TabsTrigger value="history" className="gap-2">
              <List className="h-4 w-4" />
              Historique
            </TabsTrigger>
          </TabsList>

          <TabsContent value="informations" className="space-y-4 mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="flex items-center gap-2">
                  <Package className="h-3.5 w-3.5 text-muted-foreground" />
                  Nom :
                </Label>
                <Input
                  id="name"
                  value={article?.name}
                  disabled={!isEditMode}
                  className={!isEditMode ? "bg-muted/50" : ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="stock" className="flex items-center gap-2">
                  <Package className="h-3.5 w-3.5 text-muted-foreground" />
                  Stock minimum :
                </Label>
                <Input
                  id="stock"
                  value={article?.currentStock}
                  disabled={!isEditMode}
                  className={!isEditMode ? "bg-muted/50" : ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="price" className="flex items-center gap-2">
                  <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                  Prix moyen :
                </Label>
                <Input
                  id="price"
                  value={article?.averagePrice}
                  disabled={!isEditMode}
                  className={!isEditMode ? "bg-muted/50" : ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="warehouse" className="flex items-center gap-2">
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                  Dépôt :
                </Label>
                {isEditMode ? (
                  <CustomSelect
                    options={warehouses}
                    value={article?.warehouseId?.toString()}
                    placeholder="Sélectionner un dépôt"
                    searchable
                  />
                ) : (
                  <Input
                    id="warehouse"
                    value={article?.warehouseName || ""}
                    disabled
                    className="bg-muted/50"
                  />
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="unit" className="flex items-center gap-2">
                  <Ruler className="h-3.5 w-3.5 text-muted-foreground" />
                  Unité :
                </Label>
                {isEditMode ? (
                  <CustomSelect
                    options={units}
                    value={article?.unitId?.toString()}
                    placeholder="Sélectionner une unité"
                    searchable
                  />
                ) : (
                  <Input
                    id="unit"
                    value={article?.unitName || ""}
                    disabled
                    className="bg-muted/50"
                  />
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="category" className="flex items-center gap-2">
                  <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                  Catégorie :
                </Label>
                {isEditMode ? (
                  <CustomSelect
                    options={categories}
                    value={article?.categoryId?.toString()}
                    placeholder="Sélectionner une catégorie"
                    searchable
                  />
                ) : (
                  <Input
                    id="category"
                    value={article?.categoryName || ""}
                    disabled
                    className="bg-muted/50"
                  />
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="history" className="space-y-4 mt-4">
            <div className="space-y-4">
              <h3 className="text-base font-semibold text-foreground">
                Historique des transactions
              </h3>
              <p className="text-sm text-muted-foreground">
                Aucun historique disponible pour le moment.
              </p>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Fermer
          </Button>
          {isEditMode && (
            <Button>
              <UserRoundPen className="h-4 w-4 mr-2" />
              Modifier le produit
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
