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
import { Separator } from "@/components/ui/separator";
import { CustomSelect } from "@/components/reusables/CustomSelect";
import { StatusBanner } from "@/components/reusables/status-banner";
import {
  Filter,
  Layers,
  ListFilter,
  Loader2,
  RotateCcw,
  FolderTree,
  Tag,
} from "lucide-react";
import { useFilterCategoriesModal } from "@/hooks/categories/useFilterCategoriesModal";

interface FilterCategoriesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FilterCategoriesModal({
  open,
  onOpenChange,
}: FilterCategoriesModalProps) {
  const {
    selectedFamilyId,
    setSelectedFamilyId,
    selectedSubfamilyId,
    setSelectedSubfamilyId,
    isLoading,
    error,
    familyOptions,
    loadingFamilies,
    familyError,
    subfamilyOptions,
    loadingSubfamilies,
    subfamilyError,
    handleApply,
    handleReset,
    clearError,
  } = useFilterCategoriesModal(() => onOpenChange(false));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtrer les catégories
          </DialogTitle>
          <DialogDescription>
            Utilisez les filtres ci-dessous pour affiner votre recherche de
            catégories.
          </DialogDescription>
        </DialogHeader>

        {/* Error banner */}
        {error && (
          <div className="mb-2">
            <StatusBanner variant="danger" title="Erreur" description={error} />
          </div>
        )}

        <Tabs defaultValue="basic" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="basic" className="gap-2">
              <Tag className="h-4 w-4" />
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
                <Label htmlFor="family" className="flex items-center gap-2">
                  <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                  Famille :
                </Label>
                <CustomSelect
                  options={familyOptions}
                  value={selectedFamilyId}
                  onValueChange={(value) => {
                    setSelectedFamilyId(String(value));
                    if (error) clearError();
                  }}
                  placeholder={
                    loadingFamilies
                      ? "Chargement des familles..."
                      : "Filtrer par famille"
                  }
                  searchable
                  disabled={isLoading || loadingFamilies}
                />
                {familyError && (
                  <p className="text-sm font-medium text-destructive mt-1">
                    {familyError}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="subfamily" className="flex items-center gap-2">
                  <FolderTree className="h-3.5 w-3.5 text-muted-foreground" />
                  Sous-famille :
                </Label>
                <CustomSelect
                  options={subfamilyOptions}
                  value={selectedSubfamilyId}
                  onValueChange={(value) => {
                    setSelectedSubfamilyId(String(value));
                    if (error) clearError();
                  }}
                  placeholder={
                    loadingSubfamilies
                      ? "Chargement des sous-familles..."
                      : "Filtrer par sous-famille"
                  }
                  searchable
                  disabled={isLoading || loadingSubfamilies}
                />
                {subfamilyError && (
                  <p className="text-sm font-medium text-destructive mt-1">
                    {subfamilyError}
                  </p>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Advanced Filters Tab */}
          <TabsContent value="advanced" className="mt-4 space-y-4">
            <p className="text-sm text-muted-foreground">
              Fonctionnalités de filtrage avancées à venir.
            </p>
          </TabsContent>
        </Tabs>

        <Separator className="my-4" />

        <DialogFooter className="flex-row justify-between sm:justify-between">
          <Button
            variant="outline"
            className="gap-2"
            onClick={handleReset}
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RotateCcw className="h-4 w-4" />
            )}
            Réinitialiser
          </Button>
          <Button className="gap-2" onClick={handleApply} disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Filter className="h-4 w-4" />
            )}
            Appliquer les filtres
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
