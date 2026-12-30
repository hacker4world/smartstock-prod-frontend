import type { CreateExportItemDto } from "./export.model";
import type { CreateRequestItemDto } from "./request.model";
import type { CreateReturnItemDto } from "./return.model";

export type SiteActionType = "export" | "request" | "return";

export interface CreateHistoryExportDto {
  date: string;
  observation?: string;
  shippingMethod: string;
  constructionSiteId: number;
  transporterName: string;
  transporterMatricule: string;
  exportItems: CreateExportItemDto[];
}

export interface CreateHistoryRequestDto {
  date: string;
  observation?: string;
  constructionSiteId: number;
  requestItems: CreateRequestItemDto[];
}

export interface CreateHistoryReturnItemDto extends CreateReturnItemDto {
  restock: boolean;
}

export interface CreateHistoryReturnDto {
  date: string;
  observation?: string;
  constructionSiteId: number;
  transporterName: string;
  transporterMatricule: string;
  returnItems: CreateHistoryReturnItemDto[];
}
