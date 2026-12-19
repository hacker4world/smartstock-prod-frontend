import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { StatusBanner } from "@/components/reusables/status-banner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Loader2,
  Save,
  Shield,
  ListChecks,
  ChevronDown,
  Package,
  Percent,
  Building2,
  Factory,
  HardHat,
  FolderTree,
  Grid3X3,
  Tags,
  Calendar,
  ArrowDownToLine,
  ArrowUpFromLine,
  ClipboardList,
  RotateCcw,
  Clock,
  CheckCircle2,
  Bell,
  Smartphone,
} from "lucide-react";
import { updateRole } from "@/services/role.service";
import { RoleResponse } from "@/models/Role.model";

// --- Constantes (Idéalement à déplacer dans un fichier partagé plus tard) ---
const permissionGroups = [
  {
    entity: "Produits",
    icon: Package,
    permissions: [
      "ACCESS_PRODUCTS_PAGE",
      "VIEW_PRODUCT",
      "CREATE_PRODUCT",
      "UPDATE_PRODUCT",
      "DELETE_PRODUCT",
    ],
  },
  {
    entity: "Fournisseurs",
    icon: Building2,
    permissions: [
      "ACCESS_SUPPLIERS_PAGE",
      "VIEW_SUPPLIER",
      "CREATE_SUPPLIER",
      "UPDATE_SUPPLIER",
      "DELETE_SUPPLIER",
    ],
  },
  {
    entity: "Fabricants",
    icon: Factory,
    permissions: [
      "ACCESS_MANUFACTURERS_PAGE",
      "VIEW_MANUFACTURER",
      "CREATE_MANUFACTURER",
      "UPDATE_MANUFACTURER",
      "DELETE_MANUFACTURER",
    ],
  },
  {
    entity: "Chantiers",
    icon: HardHat,
    permissions: [
      "ACCESS_CONSTRUCTION_SITES_PAGE",
      "VIEW_CONSTRUCTION_SITE",
      "CREATE_CONSTRUCTION_SITE",
      "UPDATE_CONSTRUCTION_SITE",
      "DELETE_CONSTRUCTION_SITE",
    ],
  },
  {
    entity: "Entrepôts",
    icon: Package,
    permissions: [
      "ACCESS_WAREHOUSES_PAGE",
      "VIEW_WAREHOUSE",
      "CREATE_WAREHOUSE",
      "UPDATE_WAREHOUSE",
      "DELETE_WAREHOUSE",
    ],
  },
  {
    entity: "Calendrier",
    icon: Calendar,
    permissions: [
      "ACCESS_CALENDAR_PAGE",
      "VIEW_CALENDAR",
      "CREATE_CALENDAR_EVENT",
      "UPDATE_CALENDAR_EVENT",
      "DELETE_CALENDAR_EVENT",
    ],
  },
  {
    entity: "Familles",
    icon: FolderTree,
    permissions: [
      "ACCESS_FAMILIES_PAGE",
      "VIEW_FAMILY",
      "CREATE_FAMILY",
      "UPDATE_FAMILY",
      "DELETE_FAMILY",
    ],
  },
  {
    entity: "Sous‑familles",
    icon: Grid3X3,
    permissions: [
      "ACCESS_SUBFAMILIES_PAGE",
      "VIEW_SUBFAMILY",
      "CREATE_SUBFAMILY",
      "UPDATE_SUBFAMILY",
      "DELETE_SUBFAMILY",
    ],
  },
  {
    entity: "Catégories",
    icon: Tags,
    permissions: [
      "ACCESS_CATEGORIES_PAGE",
      "VIEW_CATEGORY",
      "CREATE_CATEGORY",
      "UPDATE_CATEGORY",
      "DELETE_CATEGORY",
    ],
  },
  {
    entity: "Entrées",
    icon: ArrowDownToLine,
    permissions: [
      "ACCESS_IMPORTS_PAGE",
      "VIEW_IMPORT",
      "CREATE_IMPORT",
      "CONFIRM_IMPORT",
      "DENY_IMPORT",
    ],
  },
  {
    entity: "Sorties",
    icon: ArrowUpFromLine,
    permissions: [
      "ACCESS_EXPORTS_PAGE",
      "VIEW_EXPORT",
      "CREATE_EXPORT",
      "CONFIRM_EXPORT",
      "DENY_EXPORT",
    ],
  },
  {
    entity: "Demandes d'articles",
    icon: ClipboardList,
    permissions: [
      "ACCESS_REQUESTS_PAGE",
      "VIEW_REQUEST",
      "CONFIRM_REQUEST",
      "DENY_REQUEST",
    ],
  },
  {
    entity: "Retours d'articles",
    icon: RotateCcw,
    permissions: [
      "ACCESS_RETURNS_PAGE",
      "VIEW_RETURN",
      "CONFIRM_RETURN",
      "DENY_RETURN",
    ],
  },
  {
    entity: "Comptes en attente",
    icon: Clock,
    permissions: [
      "ACCESS_PENDING_ACCOUNTS_PAGE",
      "VIEW_PENDING_ACCOUNT",
      "CONFIRM_PENDING_ACCOUNT",
      "DELETE_PENDING_ACCOUNT",
    ],
  },
  {
    entity: "Comptes confirmés",
    icon: CheckCircle2,
    permissions: [
      "ACCESS_CONFIRMED_ACCOUNTS_PAGE",
      "VIEW_CONFIRMED_ACCOUNT",
      "UPDATE_CONFIRMED_ACCOUNT",
      "DELETE_CONFIRMED_ACCOUNT",
    ],
  },
  {
    entity: "Rôles",
    icon: Shield,
    permissions: [
      "ACCESS_ROLES_PAGE",
      "VIEW_ROLE",
      "CREATE_ROLE",
      "UPDATE_ROLE",
      "DELETE_ROLE",
    ],
  },
  {
    entity: "Unités",
    icon: Package, // or consider Ruler from lucide-react
    permissions: [
      "ACCESS_UNITS_PAGE",
      "VIEW_UNIT",
      "CREATE_UNIT",
      "UPDATE_UNIT",
      "DELETE_UNIT",
    ],
  },
  {
    entity: "Notifications",
    icon: Bell, // add Bell to the lucide-react imports
    permissions: ["ACCESS_NOTIFICATIONS_PAGE", "VIEW_NOTIFICATION"],
  },
  {
    entity: "Tâches",
    icon: ListChecks,
    permissions: [
      "VIEW_TASK",
      "CREATE_TASK",
      "UPDATE_TASK",
      "UPDATE_TASK_STATUS",
      "DELETE_TASK",
    ],
  },
  {
    entity: "TVA",
    icon: Percent,
    permissions: [
      "ACCESS_TVA_PAGE",
      "VIEW_TVA",
      "CREATE_TVA",
      "UPDATE_TVA",
      "DELETE_TVA",
    ],
  },
  {
    entity: "Application mobile",
    icon: Smartphone,
    permissions: ["ACCESS_MOBILE_APP", "MANAGE_ALL_CONSTRUCTION_SITES"],
  },
];

const permissionLabels: Record<string, string> = {
  ACCESS_PRODUCTS_PAGE: "Accès à la page",
  VIEW_PRODUCT: "Voir",
  CREATE_PRODUCT: "Créer",
  UPDATE_PRODUCT: "Modifier",
  DELETE_PRODUCT: "Supprimer",
  ACCESS_SUPPLIERS_PAGE: "Accès à la page",
  VIEW_SUPPLIER: "Voir",
  CREATE_SUPPLIER: "Créer",
  UPDATE_SUPPLIER: "Modifier",
  DELETE_SUPPLIER: "Supprimer",
  ACCESS_MANUFACTURERS_PAGE: "Accès à la page",
  VIEW_MANUFACTURER: "Voir",
  CREATE_MANUFACTURER: "Créer",
  UPDATE_MANUFACTURER: "Modifier",
  DELETE_MANUFACTURER: "Supprimer",
  ACCESS_CONSTRUCTION_SITES_PAGE: "Accès à la page",
  VIEW_CONSTRUCTION_SITE: "Voir",
  CREATE_CONSTRUCTION_SITE: "Créer",
  UPDATE_CONSTRUCTION_SITE: "Modifier",
  DELETE_CONSTRUCTION_SITE: "Supprimer",
  ACCESS_WAREHOUSES_PAGE: "Accès à la page",
  VIEW_WAREHOUSE: "Voir",
  CREATE_WAREHOUSE: "Créer",
  UPDATE_WAREHOUSE: "Modifier",
  DELETE_WAREHOUSE: "Supprimer",
  ACCESS_CALENDAR_PAGE: "Accès à la page",
  VIEW_CALENDAR: "Voir le calendrier",
  CREATE_CALENDAR_EVENT: "Créer un événement",
  ACCESS_FAMILIES_PAGE: "Accès à la page",
  VIEW_FAMILY: "Voir",
  CREATE_FAMILY: "Créer",
  UPDATE_FAMILY: "Modifier",
  DELETE_FAMILY: "Supprimer",
  ACCESS_SUBFAMILIES_PAGE: "Accès à la page",
  VIEW_SUBFAMILY: "Voir",
  CREATE_SUBFAMILY: "Créer",
  UPDATE_SUBFAMILY: "Modifier",
  DELETE_SUBFAMILY: "Supprimer",
  ACCESS_CATEGORIES_PAGE: "Accès à la page",
  VIEW_CATEGORY: "Voir",
  CREATE_CATEGORY: "Créer",
  UPDATE_CATEGORY: "Modifier",
  DELETE_CATEGORY: "Supprimer",
  ACCESS_IMPORTS_PAGE: "Accès à la page",
  VIEW_IMPORT: "Voir",
  CREATE_IMPORT: "Créer",
  CONFIRM_IMPORT: "Confirmer",
  DENY_IMPORT: "Refuser",
  ACCESS_EXPORTS_PAGE: "Accès à la page",
  VIEW_EXPORT: "Voir",
  CREATE_EXPORT: "Créer",
  CONFIRM_EXPORT: "Confirmer",
  DENY_EXPORT: "Refuser",
  ACCESS_REQUESTS_PAGE: "Accès à la page",
  VIEW_REQUEST: "Voir",
  CONFIRM_REQUEST: "Confirmer",
  DENY_REQUEST: "Refuser",
  ACCESS_RETURNS_PAGE: "Accès à la page",
  VIEW_RETURN: "Voir",
  CONFIRM_RETURN: "Confirmer",
  DENY_RETURN: "Refuser",
  ACCESS_PENDING_ACCOUNTS_PAGE: "Accès à la page",
  VIEW_PENDING_ACCOUNT: "Voir",
  CONFIRM_PENDING_ACCOUNT: "Confirmer",
  DELETE_PENDING_ACCOUNT: "Supprimer",
  ACCESS_CONFIRMED_ACCOUNTS_PAGE: "Accès à la page",
  VIEW_CONFIRMED_ACCOUNT: "Voir",
  UPDATE_CONFIRMED_ACCOUNT: "Modifier",
  DELETE_CONFIRMED_ACCOUNT: "Supprimer",
  // Roles
  ACCESS_ROLES_PAGE: "Accès à la page",
  VIEW_ROLE: "Voir",
  CREATE_ROLE: "Créer",
  UPDATE_ROLE: "Modifier",
  DELETE_ROLE: "Supprimer",
  // Units
  ACCESS_UNITS_PAGE: "Accès à la page",
  VIEW_UNIT: "Voir",
  CREATE_UNIT: "Créer",
  UPDATE_UNIT: "Modifier",
  DELETE_UNIT: "Supprimer",
  // Notifications
  ACCESS_NOTIFICATIONS_PAGE: "Accès à la page",
  VIEW_NOTIFICATION: "Voir les notifications",
  UPDATE_CALENDAR_EVENT: "Modifier un événement",
  DELETE_CALENDAR_EVENT: "Supprimer un événement",
  // Tasks
  ACCESS_TASKS_PAGE: "Accès à la page",
  VIEW_TASK: "Voir",
  CREATE_TASK: "Créer",
  UPDATE_TASK: "Modifier",
  UPDATE_TASK_STATUS: "Modifier le statut",
  DELETE_TASK: "Supprimer",
  // TVA
  ACCESS_TVA_PAGE: "Accès à la page",
  VIEW_TVA: "Voir",
  CREATE_TVA: "Créer",
  UPDATE_TVA: "Modifier",
  DELETE_TVA: "Supprimer",
  // Mobile app
  ACCESS_MOBILE_APP: "Accéder à l'application mobile",
  MANAGE_ALL_CONSTRUCTION_SITES: "Gérer tous les chantiers",
};
// -----------------------------------------------------------------------------------------

const roleNameSchema = z.object({
  name: z.string().min(1, "Le nom du rôle est requis"),
});
type RoleNameForm = z.infer<typeof roleNameSchema>;

interface UpdateRoleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: RoleResponse | null;
  onRoleUpdated?: () => void;
}

export function UpdateRoleModal({
  open,
  onOpenChange,
  role,
  onRoleUpdated,
}: UpdateRoleModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("name");
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(
    Object.fromEntries(permissionGroups.map((g) => [g.entity, true])),
  );
  const [selectedPermissions, setSelectedPermissions] = useState<
    Record<string, boolean>
  >({});

  const form = useForm<RoleNameForm>({
    resolver: zodResolver(roleNameSchema),
    defaultValues: { name: "" },
  });

  useEffect(() => {
    if (open && role) {
      form.reset({ name: role.name });

      // Création de l'objet d'état pour les switches
      const initialPerms: Record<string, boolean> = {};

      if (role.permissions && Array.isArray(role.permissions)) {
        role.permissions.forEach((perm: any) => {
          // Si perm est un objet (ex: { id: 1, name: "VIEW_PRODUCT" })
          if (typeof perm === "object" && perm !== null && perm.name) {
            initialPerms[perm.name] = true;
          }
          // Si perm est une simple chaîne de caractères (ex: "VIEW_PRODUCT")
          else if (typeof perm === "string") {
            initialPerms[perm] = true;
          }
        });
      }

      setSelectedPermissions(initialPerms);
      setActiveTab("name");
      setError(null);
    }
  }, [role, open, form]);

  const onSubmit = async (data: RoleNameForm) => {
    if (!role) return;
    setIsLoading(true);
    setError(null);

    const permissions = Object.keys(selectedPermissions).filter(
      (key) => selectedPermissions[key],
    );

    try {
      await updateRole(role.id, {
        name: data.name,
        permissions: permissions,
      });

      onOpenChange(false);
      if (onRoleUpdated) onRoleUpdated();
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        "Une erreur est survenue lors de la modification du rôle.";
      setError(Array.isArray(message) ? message.join(", ") : message);
    } finally {
      setIsLoading(false);
    }
  };

  const resetAndClose = () => {
    form.reset();
    setActiveTab("name");
    setError(null);
    setSelectedPermissions({});
    onOpenChange(false);
  };

  const handleNextTab = async () => {
    const isValid = await form.trigger("name");
    if (isValid) {
      setActiveTab("permissions");
    }
  };

  if (!role) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={(newOpen) => {
        if (!newOpen) resetAndClose();
      }}
    >
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Shield className="h-5 w-5" />
            Modifier le rôle
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="w-full">
            {error && (
              <div className="mb-4">
                <StatusBanner
                  variant="danger"
                  title="Erreur"
                  description={error}
                />
              </div>
            )}

            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="name" className="gap-2">
                  <Shield className="h-4 w-4" />
                  Nom du rôle
                </TabsTrigger>
                <TabsTrigger value="permissions" className="gap-2">
                  <ListChecks className="h-4 w-4" />
                  Permissions
                </TabsTrigger>
              </TabsList>

              <TabsContent value="name" className="mt-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nom du rôle</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Ex: Administrateur, Gestionnaire..."
                          disabled={isLoading}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter className="gap-2 mt-6">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetAndClose}
                    disabled={isLoading}
                  >
                    Annuler
                  </Button>
                  <Button
                    type="button"
                    onClick={handleNextTab}
                    disabled={isLoading}
                  >
                    Suivant
                  </Button>
                </DialogFooter>
              </TabsContent>

              <TabsContent value="permissions" className="mt-4">
                <ScrollArea className="h-[400px] pr-4">
                  <div className="space-y-3">
                    {permissionGroups.map((group) => {
                      const Icon = group.icon;
                      const isOpen = openGroups[group.entity] ?? true;

                      return (
                        <Collapsible
                          key={group.entity}
                          open={isOpen}
                          onOpenChange={(open) =>
                            setOpenGroups((prev) => ({
                              ...prev,
                              [group.entity]: open,
                            }))
                          }
                          className="rounded-lg border border-border bg-card p-3 transition-colors hover:border-border/80"
                        >
                          <CollapsibleTrigger className="flex w-full items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                                <Icon className="h-4 w-4" />
                              </div>
                              <span className="text-sm font-medium">
                                {group.entity}
                              </span>
                            </div>
                            <ChevronDown
                              className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${
                                isOpen ? "rotate-0" : "-rotate-90"
                              }`}
                            />
                          </CollapsibleTrigger>
                          <CollapsibleContent className="mt-3 space-y-2">
                            {group.permissions.map((permKey) => (
                              <div
                                key={permKey}
                                className="flex items-center justify-between rounded-md px-3 py-2 hover:bg-muted/50"
                              >
                                <Label
                                  htmlFor={`update-perm-${permKey}`}
                                  className="text-sm font-normal cursor-pointer flex-1"
                                >
                                  {permissionLabels[permKey] ?? permKey}
                                </Label>
                                <Switch
                                  id={`update-perm-${permKey}`}
                                  checked={!!selectedPermissions[permKey]}
                                  onCheckedChange={(checked) =>
                                    setSelectedPermissions((prev) => ({
                                      ...prev,
                                      [permKey]: checked,
                                    }))
                                  }
                                  disabled={isLoading}
                                />
                              </div>
                            ))}
                          </CollapsibleContent>
                        </Collapsible>
                      );
                    })}
                  </div>
                </ScrollArea>

                <DialogFooter className="gap-2 mt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setActiveTab("name")}
                    disabled={isLoading}
                  >
                    Retour
                  </Button>
                  <Button type="submit" disabled={isLoading} className="gap-2">
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Enregistrer les modifications
                  </Button>
                </DialogFooter>
              </TabsContent>
            </Tabs>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
