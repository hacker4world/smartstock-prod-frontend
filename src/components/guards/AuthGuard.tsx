import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";
import type { PermissionName } from "@/models/permissions.enum";
import { ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AuthGuardProps {
  children: React.ReactNode;
  /** Optional permission required to access this route. */
  permission?: PermissionName;
}

export function AuthGuard({ children, permission }: AuthGuardProps) {
  const token = useAuthStore((state) => state.token);
  const permissions = useAuthStore((state) => state.permissions);
  const location = useLocation();

  // 1. Not authenticated → redirect to login, preserving intended destination
  if (!token) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  // 2. Permission required but user doesn't have it → access denied
  if (permission) {
    const hasPermission = permissions?.some((p) => p.name === permission);

    if (!hasPermission) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background p-4">
          <div className="flex max-w-md flex-col items-center gap-6 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-destructive/10">
              <ShieldX className="h-10 w-10 text-destructive" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-foreground">
                Accès refusé
              </h1>
              <p className="text-sm text-muted-foreground">
                Vous n'avez pas la permission requise pour accéder à cette page.
                Contactez un administrateur si vous pensez qu'il s'agit d'une
                erreur.
              </p>
            </div>
            <Button variant="outline" onClick={() => window.history.back()}>
              Retour
            </Button>
          </div>
        </div>
      );
    }
  }

  // 3. Authenticated (and has required permission if specified) → render page
  return <>{children}</>;
}
