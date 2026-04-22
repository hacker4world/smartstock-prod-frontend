import { StatCard } from "@/components/dashboard/StatCard";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { FilterVerifiedAccountsModal } from "@/components/modals/verified-accounts/FilterVerifiedAccountsModal";
import { VerifiedAccountDetailsModal } from "@/components/modals/verified-accounts/VerifiedAccountDetailsModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useVerifiedAccounts } from "@/hooks/verified-accounts/useVerifiedAccounts";
import { AccountModel } from "@/models/Account.model";
import {
  Badge,
  BarChart3,
  ClipboardCheck,
  CreditCard,
  Eye,
  Filter,
  HardHat,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  User,
  UserRoundPen,
  UserX,
  Warehouse,
} from "lucide-react";
import React from "react";

export const accounts: AccountModel[] = [
  {
    id: 1,
    nom: "Abdelaziz",
    prenom: "Arfaoui",
    confirme: true,
    nom_utilisateur: "abdelaziz_arfaoui",
    role: "admin",
  },
];

export const VerifiedAccounts = () => {
  const {
    selectedAccount,
    showDeleteModal,
    setShowDeleteModal,
    setSelectedAccount,
    handleConfirmDeleteAccount,
    showDetailsModal,
    setShowDetailsModal,
    filterModal,
    setFilterModal,
  } = useVerifiedAccounts();

  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Management des comptes
          </h1>
          <p className="text-muted-foreground mt-1">
            Gérez les comptes utilisant l'application
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatCard
          title="Administrateurs"
          value={"3"}
          icon={ShieldCheck}
          delay={0}
        />
        <StatCard title="Magaziniers" value={"3"} icon={Warehouse} delay={0} />
        <StatCard title="Responsables" value={"3"} icon={HardHat} delay={0} />
        <StatCard title="Non confirmés" value={"3"} icon={UserX} delay={0} />
      </div>

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher comptes par nom ou prénom"
            className="pl-10 h-10 bg-background border-input shadow-sm focus-visible:ring-1"
          />
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setFilterModal(true)}
            variant="outline"
            className="gap-2 border-border h-10 shadow-sm"
          >
            <Filter className="h-4 w-4" />
            Filtres avancés
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full caption-bottom text-sm">
          <thead className="[&_tr]:border-b">
            <tr className="border-b border-border/50 bg-muted/30 transition-colors hover:bg-muted/40">
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Prénom
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">Nom</span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <UserRoundPen className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Nom Utilisateur
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">Role</span>
                </div>
              </th>
              <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                <span className="uppercase text-xs tracking-wider">
                  Actions
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="[&_tr:last-child]:border-0">
            {accounts.map((account) => (
              <tr
                key={account.id}
                className="border-b border-border/50 transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
              >
                <td className="px-6 py-4 align-middle">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-sm ring-1 ring-primary/20">
                      <User />
                    </div>
                    <span className="font-medium text-foreground">
                      {account.nom}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 align-middle">
                  <span className="text-foreground/80">{account.prenom}</span>
                </td>
                <td className="px-6 py-4 align-middle">
                  <span className="text-foreground/80">
                    {account.nom_utilisateur}
                  </span>
                </td>
                <td className="px-6 py-4 align-middle">
                  <span className="text-foreground/80">
                    {account.role == "admin" && "Administrateur"}
                    {account.role == "admin1" && "Administrateur 1"}
                    {account.role == "admin2" && "Administrateur 2"}
                    {account.role == "magazinier" && "Magazinier"}
                    {account.role == "responsable-chantier" &&
                      "Responsable Chantier"}
                  </span>
                </td>

                <td className="px-6 py-4 text-right align-middle">
                  <div className="flex items-center justify-end gap-2">
                    {/* View Button */}
                    <Button
                      onClick={() => {
                        setSelectedAccount(account);
                        setShowDetailsModal(true);
                      }}
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                    >
                      <span className="sr-only">Voir détails</span>
                      <Eye className="h-4 w-4" />
                    </Button>

                    {/* Delete Button */}
                    <Button
                      onClick={() => {
                        setSelectedAccount(account);
                        setShowDeleteModal(true);
                      }}
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    >
                      <span className="sr-only">Supprimer</span>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDeleteModal
        title="Supprimer compte"
        description="Voulez vous vraiment supprimer ce compte ?"
        onOpenChange={setShowDeleteModal}
        onConfirm={() => {
          handleConfirmDeleteAccount();
        }}
        open={showDeleteModal}
      />

      <VerifiedAccountDetailsModal
        open={showDetailsModal}
        account={selectedAccount}
        onOpenChange={() => setShowDetailsModal(false)}
      />

      <FilterVerifiedAccountsModal
        open={filterModal}
        onOpenChange={() => setFilterModal(false)}
      />
    </DashboardLayout>
  );
};
