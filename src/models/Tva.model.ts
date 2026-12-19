export interface TvaModel {
  id: number;
  amount: number;
}

export interface CreateTvaRequest {
  amount: number;
}

export interface UpdateTvaRequest {
  amount?: number;
}

export interface TvaResponse {
  id: number;
  amount: number;
}
