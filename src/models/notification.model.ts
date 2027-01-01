export enum NotificationType {
  NEW_ACCOUNT = "new-account",
  NEW_IMPORT = "new-import",
  NEW_EXPORT = "new-export",
  NEW_REQUEST = "new-request",
  NEW_RETURN = "new-return",
  STOCK_ALERT = "stock-alert",
  EVENT_REMINDER = "event-reminder",
  NEW_TASK = "new-task",
  TASK_COMPLETED = "task-completed",
  IMPORT_CONFIRMED = "import-confirmed",
  EXPORT_CONFIRMED = "export-confirmed",
  PURCHASE_REQUEST_CONFIRMED = "purchase-request-confirmed",
  REQUEST_CONFIRMED = "request-confirmed",
  RETURN_CONFIRMED = "return-confirmed",
}

/**
 * One unseen inbox entry returned by `GET /notifications/unseen`.
 * `id` is the per-account inbox row id used to mark it as seen.
 */
export interface InboxNotification {
  id: number;
  notificationId: number;
  date: string;
  message: string;
  type: NotificationType;
  isSeen: boolean;
}

export interface UnseenNotificationsData {
  items: InboxNotification[];
  unseenCount: number;
}

export type AllNotificationsData = UnseenNotificationsData;
