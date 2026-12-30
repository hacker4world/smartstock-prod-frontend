import {
  ConstructionSite,
  ConstructionSiteLocationType,
  ConstructionSiteStatus,
} from "./ConstructionSite.model";

export interface SiteManager {
  id: number;
  name: string;
}

/** Simplified model used in the UI (derived from the API ConstructionSite) */
export interface SiteModel {
  id: number;
  name: string;
  address: string;
  locationType: ConstructionSiteLocationType;
  lat: number | null;
  long: number | null;
  status: ConstructionSiteStatus;
  completedAt: string | null;
  managers: SiteManager[];
  createdAt: string;
  updatedAt: string;
}

/** Maps an API ConstructionSite (with nested manager Accounts) into a UI-friendly SiteModel */
export function mapToSiteModel(site: ConstructionSite): SiteModel {
  const managers = (site.managers ?? [])
    .filter(Boolean)
    .map((manager) => ({
      id: manager.id,
      name: `${manager.firstname ?? ""} ${manager.lastname ?? ""}`.trim(),
    }));

  return {
    id: site.id,
    name: site.name,
    address: site.address,
    locationType: site.locationType ?? "manual",
    lat: site.lat ?? null,
    long: site.long ?? null,
    status: site.status ?? "not_started",
    completedAt: site.completedAt ?? null,
    managers,
    createdAt: site.createdAt,
    updatedAt: site.updatedAt,
  };
}

/** Human-readable list of the site's managers (comma separated). */
export function formatSiteManagers(managers: SiteManager[] | undefined): string {
  return (managers ?? [])
    .map((manager) => manager.name)
    .filter(Boolean)
    .join(", ");
}
