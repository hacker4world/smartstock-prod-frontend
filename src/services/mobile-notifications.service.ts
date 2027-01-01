import { apiClient } from "./axios.client";
import type { ApiResponse } from "@/models/global.model";
import type {
  AllNotificationsData,
  InboxNotification,
  UnseenNotificationsData,
} from "@/models/notification.model";

/** Unseen notifications from the logged-in account's mobile inbox. */
export async function fetchMobileUnseenNotifications(): Promise<
  ApiResponse<UnseenNotificationsData>
> {
  const { data } = await apiClient.get<ApiResponse<UnseenNotificationsData>>(
    "/notifications/mobile/unseen",
  );
  return data;
}

/** Every notification from the logged-in account's mobile inbox. */
export async function fetchMobileInboxNotifications(): Promise<
  ApiResponse<AllNotificationsData>
> {
  const { data } = await apiClient.get<ApiResponse<AllNotificationsData>>(
    "/notifications/mobile/inbox",
  );
  return data;
}

/** Removes every notification from the logged-in account's mobile inbox. */
export async function clearAllMobileInboxNotifications(): Promise<
  ApiResponse<null>
> {
  const { data } = await apiClient.delete<ApiResponse<null>>(
    "/notifications/mobile/inbox",
  );
  return data;
}

/** Marks one mobile inbox entry as seen for the logged-in account. */
export async function markMobileInboxNotificationAsSeen(
  id: number,
): Promise<ApiResponse<InboxNotification>> {
  const { data } = await apiClient.patch<ApiResponse<InboxNotification>>(
    `/notifications/mobile/inbox/${id}/seen`,
  );
  return data;
}

/** Marks every unseen mobile inbox entry as seen for the logged-in account. */
export async function markAllMobileInboxNotificationsAsSeen(): Promise<
  ApiResponse<null>
> {
  const { data } = await apiClient.patch<ApiResponse<null>>(
    "/notifications/mobile/inbox/seen-all",
  );
  return data;
}
