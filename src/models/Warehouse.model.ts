export type WarehouseLocationType = "manual" | "map";

export interface WarehouseModel {
  id: number;
  name: string;
  address?: string | null;
  locationType?: WarehouseLocationType;
  lat?: number | null;
  long?: number | null;
}

export interface CreateWarehouseRequest {
  name: string;
  address?: string;
  locationType?: WarehouseLocationType;
  lat?: number | null;
  long?: number | null;
}

export interface UpdateWarehouseRequest {
  name?: string;
  address?: string;
  locationType?: WarehouseLocationType;
  lat?: number | null;
  long?: number | null;
}

export interface WarehouseResponse {
  id: number;
  name: string;
  address: string | null;
  locationType: WarehouseLocationType;
  lat: number | null;
  long: number | null;
  createdAt: string;
  updatedAt: string;
}