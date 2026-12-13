import { apiClient } from "./axios.client";

export async function fetchAllNotifications() {
  return apiClient.post("/notifications/list");
}

/** Notifications the logged-in account has not seen yet. */
export async function fetchUnseenNotifications() {
  return apiClient.get("/notifications/unseen");
}

export async function markNotificationSeen(id: number) {
  return apiClient.patch(`/notifications/${id}/seen`);
}

/** Marks every unseen notification as seen, or only the given type. */
export async function markAllNotificationsSeen(type?: string) {
  return apiClient.patch("/notifications/seen-all", type ? { type } : {});
}
