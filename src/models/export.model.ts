export enum ExportType {
  TO_WAREHOUSE = "to-warehouse",
  TO_CONSTRUCTION_SITE = "to-construction-site",
  EXTERNAL = "external",
}

export interface CreateExportItemDto {
  productId: number;
  exitedStock: number;
  unitPrice: number;
}

export interface CreateExportDto {
  date: string;
  observation?: string;
  exportType: ExportType;
  warehouseId?: number;
  constructionSiteId?: number;
  entrepriseName?: string;
  address?: string;
  matriculeFiscale?: string;
  clientName?: string;
  withTransporter?: boolean;
  transporterName?: string;
  transporterMatricule?: string;
  exportItems?: CreateExportItemDto[];
  accountId: number;
}

export interface UpdateExportItemDto {
  id?: number;
  productId: number;
  exitedStock: number;
  unitPrice: number;
}

export interface UpdateExportDto {
  date?: string;
  observation?: string;
  exportType?: ExportType;
  warehouseId?: number;
  constructionSiteId?: number;
  entrepriseName?: string;
  address?: string;
  matriculeFiscale?: string;
  clientName?: string;
  withTransporter?: boolean;
  transporterName?: string;
  transporterMatricule?: string;
  exportItems?: UpdateExportItemDto[];
}

export interface ExportFilters {
  observation?: string;
  exportType?: ExportType;
  warehouseId?: number;
  constructionSiteId?: number;
  confirmed?: boolean;
  dateFrom?: string;
  dateTo?: string;
  productId?: number;
}

export interface ListExportDto {
  page?: number;
  pageSize?: number;
  filters?: ExportFilters;
  accountId?: number;
}

// ---------------------------------------------------------------------------
// Response types
// ---------------------------------------------------------------------------

export interface ExportItem {
  id: number;
  exitedStock: number;
  unitPrice: number;
  product: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface ExportEntity {
  id: number;
  date: string;
  observation: string | null;
  confirmed: boolean;
  exportType: ExportType;
  warehouse: Record<string, unknown> | null;
  constructionSite: Record<string, unknown> | null;
  entrepriseName: string | null;
  address: string | null;
  matriculeFiscale: string | null;
  clientName: string | null;
  withTransporter: boolean;
  transporterName: string | null;
  transporterMatricule: string | null;
  exportItems: ExportItem[];
  account: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface SuccessResponse<T> {
  message: string;
  data: T;
}

export interface PaginatedExports {
  items: ExportEntity[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;
}

