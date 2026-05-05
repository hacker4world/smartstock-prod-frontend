// /src/components/modals/articles/FilterProductsModal.tsx
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  CustomSelect,
  IconSelectOption,
} from "@/components/reusables/CustomSelect";
import {
  Building2,
  Filter,
  ListFilter,
  Package,
  PackageMinus,
  RotateCcw,
  Ruler,
  Tag,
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

const stockStatus: IconSelectOption[] = [
  { value: "all", label: "Tous" },
  { value: "normal", label: "Stock normal" },
  { value: "limited", label: "Quantité limitée" },
  { value: "out", label: "Épuisé" },
];

interface FilterProductsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FilterProductsModal({
  open,
  onOpenChange,
}: FilterProductsModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtrer les produits
          </DialogTitle>
          <DialogDescription>
            Utilisez les filtres ci-dessous pour affiner votre recherche de
            produits.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="basic" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="basic" className="gap-2">
              <Package className="h-4 w-4" />
              Filtres basiques
            </TabsTrigger>
            <TabsTrigger value="advanced" className="gap-2">
              <ListFilter className="h-4 w-4" />
              Filtres avancés
            </TabsTrigger>
          </TabsList>

          {/* Basic Filters Tab */}
          <TabsContent value="basic" className="space-y-4 mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="stock-status"
                  className="flex items-center gap-2"
                >
                  <PackageMinus className="h-3.5 w-3.5 text-muted-foreground" />
                  État du stock :
                </Label>
                <CustomSelect
                  options={stockStatus}
                  placeholder="Filtrer par état du stock"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="warehouse" className="flex items-center gap-2">
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                  Dépôt :
                </Label>
                <CustomSelect
                  options={warehouses}
                  placeholder="Filtrer par dépôt"
                  searchable
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unit" className="flex items-center gap-2">
                  <Ruler className="h-3.5 w-3.5 text-muted-foreground" />
                  Unité :
                </Label>
                <CustomSelect
                  options={units}
                  placeholder="Filtrer par unité"
                  searchable
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category" className="flex items-center gap-2">
                  <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                  Catégorie :
                </Label>
                <CustomSelect
                  options={categories}
                  placeholder="Filtrer par catégorie"
                  searchable
                />
              </div>
            </div>
          </TabsContent>

          {/* Advanced Filters Tab */}
          <TabsContent value="advanced" className="mt-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="min-price" className="flex items-center gap-2">
                  <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                  Prix min :
                </Label>
                <Input
                  id="min-price"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="max-price" className="flex items-center gap-2">
                  <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                  Prix max :
                </Label>
                <Input
                  id="max-price"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                />
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <Separator className="my-4" />

        <DialogFooter className="flex-row justify-between sm:justify-between">
          <Button variant="outline" className="gap-2">
            <RotateCcw className="h-4 w-4" />
            Réinitialiser
          </Button>
          <Button className="gap-2">
            <Filter className="h-4 w-4" />
            Appliquer les filtres
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
