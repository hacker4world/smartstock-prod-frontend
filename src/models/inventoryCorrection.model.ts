export type InventoryCorrectionStatus =
  | "in_progress"
  | "completed"
  | "cancelled";

export type InventoryCorrectionType =
  | "annual"
  | "monthly"
  | "unopinionated";

export interface InventoryCorrectionItem {
  id: number;
  productId: number;
  productName: string | null;
  warehouseId: number;
  warehouseName: string | null;
  snapshotStock: number;
  countedStock: number | null;
  liveAtCompletion: number | null;
  inFlightDelta: number | null;
  appliedDelta: number | null;
  finalStock: number | null;
}

export interface InventoryCorrection {
  id: number;
  status: InventoryCorrectionStatus;
  type: InventoryCorrectionType;
  notes: string | null;
  startedById: number | null;
  startedAt: string;
  completedById: number | null;
  completedAt: string | null;
  cancelledById: number | null;
  cancelledAt: string | null;
  items: InventoryCorrectionItem[];
}

export interface InventoryCorrectionSummary {
  id: number;
  status: InventoryCorrectionStatus;
  type: InventoryCorrectionType;
  notes: string | null;
  startedById: number | null;
  startedAt: string;
  completedById: number | null;
  completedAt: string | null;
  cancelledById: number | null;
  cancelledAt: string | null;
  totalItems: number;
  countedItems: number;
}

export interface StartInventoryCorrectionRequest {
  type?: InventoryCorrectionType;
  warehouseIds?: number[];
  productIds?: number[];
  notes?: string;
}
