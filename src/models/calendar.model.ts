import { ExportEntity } from "./export.model";
import { ImportResponse } from "./import-export.dtos";

export interface CalendarDto {
  month: number; // 1-12
  year: number; // 1900-2100
  productId?: number;
}

// src/models/calendar.model.ts
export interface CustomEventData {
  id: number;
  name: string;
  description: string;
  date: string;
}

export interface CalendarMonthData {
  imports: ImportResponse[];
  exports: ExportEntity[];
  events: CustomEventData[];
}
