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
import { SiteModel } from "@/models/Site.model";
import { cn } from "@/lib/utils";
import { useState } from "react";
import {
  HardHat,
  IdCard,
  List,
  MapPin,
  User,
  UserRoundPen,
} from "lucide-react";

interface SiteDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  site: SiteModel | null;
}

export function SiteDetailsModal({
  open,
  onOpenChange,
  site,
}: SiteDetailsModalProps) {
  const [isEditMode, setIsEditMode] = useState(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">{site?.name}</DialogTitle>
        </DialogHeader>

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
              Informations du chantier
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
                  <HardHat className="h-3.5 w-3.5 text-muted-foreground" />
                  Nom :
                </Label>
                <Input
                  id="name"
                  value={site?.name}
                  disabled={!isEditMode}
                  className={!isEditMode ? "bg-muted/50" : ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address" className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  Adresse :
                </Label>
                <Input
                  id="address"
                  value={site?.address}
                  disabled={!isEditMode}
                  className={!isEditMode ? "bg-muted/50" : ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="manager" className="flex items-center gap-2">
                  <User className="h-3.5 w-3.5 text-muted-foreground" />
                  Responsable :
                </Label>
                <Input
                  id="manager"
                  value={site?.managerName}
                  disabled={!isEditMode}
                  className={!isEditMode ? "bg-muted/50" : ""}
                />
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
              Modifier le chantier
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
