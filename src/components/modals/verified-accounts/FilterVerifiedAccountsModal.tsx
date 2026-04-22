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
import { Switch } from "@/components/ui/switch";
import {
  CustomSelect,
  IconSelectOption,
} from "@/components/reusables/CustomSelect";
import {
  Filter,
  RotateCcw,
  Phone,
  IdCard,
  Calendar,
  CreditCard,
  Car,
  AlertTriangle,
  Clock,
  BarChart3,
  FileText,
  User2,
  Paperclip,
  Map,
  Tag,
  ArrowRightToLine,
  User,
  UserRoundPen,
  ClipboardCheck,
  ShieldPlus,
  Warehouse,
  HardHat,
  ListFilter,
} from "lucide-react";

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

interface CustomerFilterModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FilterVerifiedAccountsModal({
  open,
  onOpenChange,
}: CustomerFilterModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtrer les clients
          </DialogTitle>
          <DialogDescription>
            Utilisez les filtres ci-dessous pour affiner votre recherche de
            clients.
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
                  <Input id="nom" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="prenom" className="flex items-center gap-2">
                    <User className="h-3.5 w-3.5 text-muted-foreground" />
                    Prenom :
                  </Label>
                  <Input id="prenom" />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="nom_utilisateur"
                    className="flex items-center gap-2"
                  >
                    <UserRoundPen className="h-3.5 w-3.5 text-muted-foreground" />
                    Nom d'Utilisateur :
                  </Label>
                  <Input id="nom_utilisateur" />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="nom_utilisateur"
                    className="flex items-center gap-2"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5 text-muted-foreground" />
                    Role
                  </Label>
                  <CustomSelect options={roleOptions} />
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Advanced Filters Tab */}
          <TabsContent
            value="advanced"
            className="mt-4 space-y-4"
          ></TabsContent>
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
