export type AnalyticsOperationKey =
  | "imports"
  | "exports"
  | "articleRequests"
  | "purchaseRequests"
  | "returns";

export type AnalyticsAdminQueueKey = "pendingAccounts" | "passwordResets";

export interface AnalyticsStockItem {
  id: number;
  name: string;
  stock: number;
  minimumStock: number;
}

export interface AnalyticsStockAlertSummary {
  count: number;
  items: AnalyticsStockItem[];
}

export interface AnalyticsPendingOperationSummary {
  key: AnalyticsOperationKey;
  count: number;
  oldestCreatedAt: string | null;
  oldestAgeDays: number | null;
  href: string;
}

export interface AnalyticsCorrectionItemSummary {
  id: number;
  startedAt: string;
  totalItems: number;
  countedItems: number;
}

export interface AnalyticsInventoryCorrectionSummary {
  count: number;
  totalItems: number;
  countedItems: number;
  oldestStartedAt: string | null;
  oldestAgeDays: number | null;
  items: AnalyticsCorrectionItemSummary[];
}

export interface AnalyticsAdminQueueSummary {
  key: AnalyticsAdminQueueKey;
  count: number;
  oldestCreatedAt: string | null;
  oldestAgeDays: number | null;
  href: string;
}

export interface AnalyticsPriorities {
  stockouts: AnalyticsStockAlertSummary | null;
  pendingOperations: AnalyticsPendingOperationSummary[];
  lowStock: AnalyticsStockAlertSummary | null;
  inventoryCorrections: AnalyticsInventoryCorrectionSummary | null;
  adminQueues: AnalyticsAdminQueueSummary[];
}

export interface AnalyticsUpcomingItem {
  id: string;
  kind: "event" | "task";
  title: string;
  description: string | null;
  date: string;
  isOverdue: boolean;
  projectName: string | null;
  href: string;
}

export type AnalyticsRecentKind =
  | "import-created"
  | "import-confirmed"
  | "export-created"
  | "export-confirmed"
  | "article-request-created"
  | "article-request-confirmed"
  | "purchase-request-created"
  | "purchase-request-confirmed"
  | "return-created"
  | "return-confirmed"
  | "inventory-correction-completed"
  | "notification";

export interface AnalyticsRecentItem {
  id: string;
  kind: AnalyticsRecentKind;
  title: string;
  description: string | null;
  date: string;
  href: string;
}

export interface AnalyticsOverviewResponse {
  generatedAt: string;
  thresholds: {
    attentionDays: number;
    criticalDays: number;
  };
  priorities: AnalyticsPriorities;
  upcoming: AnalyticsUpcomingItem[];
  recent: AnalyticsRecentItem[];
}
