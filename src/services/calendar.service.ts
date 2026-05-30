import { CalendarDto, CalendarMonthData } from "@/models/calendar.model";
import { SuccessResponse } from "@/models/export.model";
import { apiClient } from "./axios.client";

const BASE_PATH = "/calendar";

export async function fetchCalendarMonth(
  dto: CalendarDto,
): Promise<SuccessResponse<CalendarMonthData>> {
  const { data } = await apiClient.post<SuccessResponse<CalendarMonthData>>(
    `${BASE_PATH}/month`,
    dto,
  );
  return data;
}
