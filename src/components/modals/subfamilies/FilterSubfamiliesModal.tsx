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
import {
  CustomSelect,
  IconSelectOption,
} from "@/components/reusables/CustomSelect";
import {
  Filter,
  Layers,
  ListFilter,
  RotateCcw,
  FolderTree,
} from "lucide-react";

const families: IconSelectOption[] = [
  { value: "1", label: "Électronique" },
  { value: "2", label: "Mécanique" },
  { value: "3", label: "Hydraulique" },
  { value: "4", label: "Pneumatique" },
];

interface FilterSubfamiliesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FilterSubfamiliesModal({
  open,
  onOpenChange,
}: FilterSubfamiliesModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtrer les sous-familles
          </DialogTitle>
          <DialogDescription>
            Utilisez les filtres ci-dessous pour affiner votre recherche de
            sous-familles.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="basic" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="basic" className="gap-2">
              <FolderTree className="h-4 w-4" />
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
                  options={families}
                  placeholder="Filtrer par famille"
                  searchable
                />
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
