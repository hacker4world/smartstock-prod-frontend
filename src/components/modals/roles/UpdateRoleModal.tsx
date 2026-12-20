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
} from "lucide-react";
import { updateRole } from "@/services/role.service";
import { RoleResponse } from "@/models/Role.model";
import { permissionGroups, permissionLabels } from "@/lib/role-permissions";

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
      <DialogContent className="sm:max-w-xl rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
              <Shield className="h-4 w-4" />
            </span>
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
              <TabsList className="grid h-auto w-full grid-cols-2 gap-1 rounded-xl bg-muted/70 p-1">
                <TabsTrigger
                  value="name"
                  className="gap-2 rounded-lg py-2 text-xs font-medium data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm sm:text-sm"
                >
                  <Shield className="h-4 w-4" />
                  Nom du rôle
                </TabsTrigger>
                <TabsTrigger
                  value="permissions"
                  className="gap-2 rounded-lg py-2 text-xs font-medium data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm sm:text-sm"
                >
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
                      <FormLabel className="flex items-center gap-2">
                        <Shield className="h-3.5 w-3.5 text-muted-foreground" />
                        Nom du rôle
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Ex: Administrateur, Gestionnaire..."
                          disabled={isLoading}
                          className="h-11"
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
                    className="h-10"
                  >
                    Annuler
                  </Button>
                  <Button
                    type="button"
                    onClick={handleNextTab}
                    disabled={isLoading}
                    className="h-10"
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
                          className="rounded-xl border border-border/70 bg-background p-3 shadow-sm transition-colors hover:border-border"
                        >
                          <CollapsibleTrigger className="flex w-full items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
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
                                className="flex items-center justify-between rounded-md px-3 py-2 transition-colors hover:bg-muted/50"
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
                    className="h-10"
                  >
                    Retour
                  </Button>
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="h-10 gap-2 shadow-sm"
                  >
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
