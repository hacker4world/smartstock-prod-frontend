import {
  Car,
  Calendar,
  AlertTriangle,
  Clock,
  IdCard,
  Globe,
  User,
  Phone,
  CreditCard,
  FileText,
  StickyNote,
  Paperclip,
  List,
  Map,
  Tag,
  ArrowRightToLine,
  Loader2,
  ShieldPlus,
  Warehouse,
  HardHat,
  Truck,
  NotepadText,
  UserRoundPen,
  ClipboardCheck,
} from "lucide-react";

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
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { cn } from "@/lib/utils";
import {
  CustomSelect,
  IconSelectOption,
} from "@/components/reusables/CustomSelect";
import { AccountModel } from "@/models/Account.model";
import { useState } from "react";

interface CustomerDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: AccountModel | null;
}

const roleOptions: IconSelectOption[] = [
  {
    label: "Administrateur",
    value: "admin",
    icon: ShieldPlus,
  },
  {
    label: "Administrateur 1",
    value: "admin1",
    icon: ShieldPlus,
  },
  {
    label: "Administrateur 2",
    value: "admin2",
    icon: ShieldPlus,
  },
  {
    label: "Magazinier",
    value: "magazinier",
    icon: Warehouse,
  },
  {
    label: "Responsable Chantier",
    value: "responsable-chantier",
    icon: HardHat,
  },
];

export function VerifiedAccountDetailsModal({
  open,
  onOpenChange,
  account,
}: CustomerDetailsModalProps) {
  const [isEditMode, setIsEditMode] = useState(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {account?.nom} {account?.prenom}
          </DialogTitle>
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
              Informations du compte
            </TabsTrigger>
            <TabsTrigger value="history" className="gap-2">
              <List className="h-4 w-4" />
              Historique du compte
            </TabsTrigger>
          </TabsList>

          <TabsContent value="informations" className="space-y-4 mt-4">
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label
                    htmlFor="matricule"
                    className="flex items-center gap-2"
                  >
                    <User className="h-3.5 w-3.5 text-muted-foreground" />
                    Nom :
                  </Label>
                  <Input
                    id="nom"
                    value={account?.nom}
                    disabled={!isEditMode}
                    className={!isEditMode ? "bg-muted/50" : ""}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="prenom" className="flex items-center gap-2">
                    <User className="h-3.5 w-3.5 text-muted-foreground" />
                    Prenom :
                  </Label>
                  <Input
                    id="prenom"
                    value={account?.prenom}
                    disabled={!isEditMode}
                    className={!isEditMode ? "bg-muted/50" : ""}
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="nom_utilisateur"
                    className="flex items-center gap-2"
                  >
                    <UserRoundPen className="h-3.5 w-3.5 text-muted-foreground" />
                    Nom d'Utilisateur :
                  </Label>
                  <Input
                    id="nom_utilisateur"
                    value={account?.nom_utilisateur}
                    disabled={!isEditMode}
                    className={!isEditMode ? "bg-muted/50" : ""}
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="nom_utilisateur"
                    className="flex items-center gap-2"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5 text-muted-foreground" />
                    Role
                  </Label>
                  <CustomSelect
                    options={roleOptions}
                    disabled={!isEditMode}
                    value={account?.role}
                  />
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="history" className="space-y-4 mt-4">
            {/* Statistics Tabs */}
            <div className="space-y-4">
              <h3 className="text-base font-semibold text-foreground">
                Historique du client :
              </h3>

              <Tabs defaultValue="rentals" className="w-full">
                <TabsList className="grid grid-cols-3 w-full">
                  <TabsTrigger value="rentals" className="gap-2">
                    <Warehouse className="h-4 w-4" />
                    <span>Entrées</span>
                  </TabsTrigger>
                  <TabsTrigger value="reservations" className="gap-2">
                    <Truck className="h-4 w-4" />
                    <span>Sorties</span>
                  </TabsTrigger>
                  <TabsTrigger value="accidents" className="gap-2">
                    <NotepadText className="h-4 w-4" />
                    <span>Demandes articles</span>
                  </TabsTrigger>
                </TabsList>

                {/* Rentals Tab */}
                <TabsContent value="rentals" className="mt-4">
                  <div className="space-y-3"></div>
                </TabsContent>

                {/* Reservations Tab */}
                <TabsContent value="reservations" className="mt-4">
                  <div className="space-y-3"></div>
                </TabsContent>

                {/* Accidents Tab */}
                <TabsContent value="accidents" className="mt-4">
                  <div className="space-y-3"></div>
                </TabsContent>
              </Tabs>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Fermer
          </Button>
          {isEditMode && <Button>Modifier compte</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
