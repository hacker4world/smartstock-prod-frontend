import { useEffect } from "react";
import { io } from "socket.io-client";
import { base_url } from "@/services/axios.client";
import { toast } from "sonner";
import { useNotificationStore } from "@/store/notificationStore";
import { useNavBadgeStore } from "@/store/navBadgeStore";
import { Notification, NotificationType } from "@/hooks/useNotifications";
import {
  CircleUser,
  Package,
  Truck,
  HardHat,
  TriangleAlert,
  CalendarClock,
} from "lucide-react";

interface StockAlertPayload {
  notificationId?: number;
  productId: number;
  productName: string;
  stock: number;
  minimumStock: number;
  outOfStock: boolean;
  message: string;
}

const typeMeta: Record<string, { icon: React.ElementType; label: string }> = {
  "new-account": { icon: CircleUser, label: "Nouveau compte" },
  "new-import": { icon: Package, label: "Nouvelle entrée" },
  "new-export": { icon: Truck, label: "Nouvelle sortie" },
  "new-request": { icon: HardHat, label: "Demande d'article" },
  "new-return": { icon: HardHat, label: "Retour d'article" },
  "stock-alert": { icon: TriangleAlert, label: "Alerte stock" },
  "event-reminder": { icon: CalendarClock, label: "Rappel d'événement" },
};

export function useWebSocketNotification() {
  const addNotification = useNotificationStore((s) => s.addNotification);
  useEffect(() => {
    const socket = io(base_url, {
      transports: ["websocket"],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });

    socket.on("connect", () => {
      console.log("Socket.IO connecté");
    });

    socket.on("notification", (data: Notification) => {
      // eslint-disable-next-line no-console
      console.log("WS notification received", data?.type, data?.id);
      try {
        // Add to Zustand store
        addNotification(data);
        // eslint-disable-next-line no-console
        console.log("WS addNotification ok");

        // Bump the green counter on the related list page (unless already there)
        useNavBadgeStore.getState().incrementForType(data.type, data.date);
        // eslint-disable-next-line no-console
        console.log("WS badge ok");
        (window as any).__hookToast = toast;

        // Show a toast. Stock alerts get a dedicated warning toast from the
        // `stock-alert` event below, so avoid showing a duplicate one here.
        if (data.type !== NotificationType.STOCK_ALERT) {
          const meta = typeMeta[data.type];
          if (meta) {
            toast(data.message, {
              description: meta.label,
            });
          } else {
            toast(data.message);
          }
        }
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error("WS handler failed", e);
      }
    });

    socket.on("stock-alert", (data: StockAlertPayload) => {
      try {
        toast.warning(data.message, {
          // Deduplicate if the same alert is re-delivered.
          id: `stock-alert-${data.notificationId ?? data.productId}`,
          description: data.outOfStock
            ? "Rupture de stock"
            : `Stock restant : ${data.stock} (minimum : ${data.minimumStock})`,
          duration: 8000,
        });
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error("WS stock-alert handler failed", e);
      }
    });

    socket.on("connect_error", (err) => {
      console.error("Erreur de connexion Socket.IO :", err.message);
    });

    socket.on("disconnect", (reason) => {
      console.log("Socket.IO déconnecté :", reason);
    });

    return () => {
      socket.disconnect();
    };
  }, [addNotification]);
}
