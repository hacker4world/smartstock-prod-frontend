import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Filter,
  RotateCcw,
  User,
  MapPin,
  ListFilter,
  Phone,
} from "lucide-react";

interface FilterManufacturersModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FilterManufacturersModal({
  open,
  onOpenChange,
}: FilterManufacturersModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtrer les fabricants
          </DialogTitle>
          <DialogDescription>
            Utilisez les filtres ci-dessous pour affiner votre recherche de
            fabricants.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="basic" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="basic" className="gap-2">
              <User className="h-4 w-4" />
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
                <Label htmlFor="address" className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  Adresse :
                </Label>
                <Input id="address" placeholder="Rechercher par adresse" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact" className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                  Contact :
                </Label>
                <Input id="contact" placeholder="Rechercher par contact" />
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
