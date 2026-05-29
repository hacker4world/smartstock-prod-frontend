import { ExportEntity } from "./export.model";
import { ImportResponse } from "./import-export.dtos";

export interface CalendarDto {
  month: number; // 1-12
  year: number; // 1900-2100
}

export interface CalendarMonthData {
  imports: ImportResponse[];
  exports: ExportEntity[];
}
