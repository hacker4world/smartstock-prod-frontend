import { apiClient } from "./axios.client";
import type { ApiResponse } from "@/models/global.model";
import type {
  AllNotificationsData,
  InboxNotification,
  UnseenNotificationsData,
} from "@/models/notification.model";

/** Unseen notifications from the logged-in account's personal inbox. */
export async function fetchUnseenNotifications(): Promise<
  ApiResponse<UnseenNotificationsData>
> {
  const { data } = await apiClient.get<ApiResponse<UnseenNotificationsData>>(
    "/notifications/unseen",
  );
  return data;
}

/** Every notification from the logged-in account's personal inbox. */
export async function fetchAllNotifications(): Promise<
  ApiResponse<AllNotificationsData>
> {
  const { data } = await apiClient.get<ApiResponse<AllNotificationsData>>(
    "/notifications/inbox",
  );
  return data;
}

/** Removes every notification from the logged-in account's inbox. */
export async function clearAllInboxNotifications(): Promise<
  ApiResponse<null>
> {
  const { data } = await apiClient.delete<ApiResponse<null>>(
    "/notifications/inbox",
  );
  return data;
}

/** Marks one inbox entry as seen for the logged-in account. */
export async function markInboxNotificationAsSeen(
  id: number,
): Promise<ApiResponse<InboxNotification>> {
  const { data } = await apiClient.patch<ApiResponse<InboxNotification>>(
    `/notifications/inbox/${id}/seen`,
  );
  return data;
}

/** Marks every unseen inbox entry as seen for the logged-in account. */
export async function markAllInboxNotificationsAsSeen(): Promise<
  ApiResponse<null>
> {
  const { data } = await apiClient.patch<ApiResponse<null>>(
    "/notifications/inbox/seen-all",
  );
  return data;
}
