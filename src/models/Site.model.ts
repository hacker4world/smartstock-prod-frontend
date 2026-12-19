import {
  ConstructionSite,
  ConstructionSiteLocationType,
  ConstructionSiteStatus,
} from "./ConstructionSite.model";

/** Simplified model used in the UI (derived from the API ConstructionSite) */
export interface SiteModel {
  id: number;
  name: string;
  address: string;
  locationType: ConstructionSiteLocationType;
  lat: number | null;
  long: number | null;
  status: ConstructionSiteStatus;
  managerName: string;
  managerId?: number;
  createdAt: string;
  updatedAt: string;
}

/** Maps an API ConstructionSite (with nested manager Account) into a UI-friendly SiteModel */
export function mapToSiteModel(site: ConstructionSite): SiteModel {
  return {
    id: site.id,
    name: site.name,
    address: site.address,
    locationType: site.locationType ?? "manual",
    lat: site.lat ?? null,
    long: site.long ?? null,
    status: site.status ?? "not_started",
    managerName: site.manager
      ? `${site.manager.firstname} ${site.manager.lastname}`
      : "—",
    managerId: site.manager?.id,
    createdAt: site.createdAt,
    updatedAt: site.updatedAt,
  };
}
