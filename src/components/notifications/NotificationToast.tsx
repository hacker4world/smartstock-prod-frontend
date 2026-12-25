import { X } from "lucide-react";
import { toast } from "sonner";
import type { InboxNotification } from "@/models/notification.model";
import { getNotificationTypeConfig } from "@/lib/notificationTypeConfig";
import { formatNotificationDate } from "@/lib/notificationDate";
import { cn } from "@/lib/utils";

export const NOTIFICATION_TOAST_DURATION = 6000;

interface NotificationToastProps {
  notification: InboxNotification;
  toastId: number | string;
}

/**
 * Rich realtime notification card styled like the dashboard's notification
 * dropdown: typed icon badge, colored accent, label, message and timestamp.
 */
export function NotificationToast({
  notification,
  toastId,
}: NotificationToastProps) {
  const config = getNotificationTypeConfig(notification.type);
  const Icon = config.icon;

  return (
    <div className="relative w-[356px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-border/70 bg-background/95 shadow-[0_24px_48px_-24px_rgba(2,6,23,0.45)] backdrop-blur-xl dark:bg-card/95">
      <span
        className={cn("absolute inset-y-0 left-0 w-1 bg-current", config.color)}
        aria-hidden="true"
      />

      <div className="flex items-start gap-3 py-3.5 pl-4 pr-10">
        <span
          className={cn(
            "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ring-foreground/10",
            config.bg,
            config.color,
          )}
        >
          <Icon className="h-5 w-5" />
        </span>

        <div className="min-w-0 flex-1">
          <span className="block truncate text-[11px] font-semibold uppercase tracking-[0.09em] text-muted-foreground">
            {config.label}
          </span>
          <p className="mt-1 break-words text-sm font-medium leading-snug text-foreground">
            {notification.message}
          </p>
          <span className="mt-1.5 block text-[11px] font-medium text-muted-foreground">
            {formatNotificationDate(notification.date)}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => toast.dismiss(toastId)}
        aria-label="Fermer la notification"
        className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X className="h-3.5 w-3.5" />
      </button>

      <div className="h-0.5 w-full overflow-hidden bg-muted/70">
        <div
          className={cn(
            "h-full w-full origin-left animate-toast-progress bg-current group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]",
            config.color,
          )}
          style={{ animationDuration: `${NOTIFICATION_TOAST_DURATION}ms` }}
        />
      </div>
    </div>
  );
}
