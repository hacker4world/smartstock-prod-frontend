import type { ApiResponse } from "@/models/global.model";
import type { AnalyticsOverviewResponse } from "@/models/analytics.model";
import { apiClient } from "./axios.client";

export function getAnalyticsOverview() {
  return apiClient.get<ApiResponse<AnalyticsOverviewResponse>>(
    "/analytics/overview",
  );
}
