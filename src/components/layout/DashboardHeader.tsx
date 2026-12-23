import {
  Bell,
  Search,
  User,
  Car,
  Calendar,
  MapPin,
  X,
  Layers,
  TriangleAlert,
  PackageMinus,
  PackageX,
  CircleUser,
  Package,
  Truck,
  HardHat,
  Clock,
  Inbox,
  CalendarClock,
  Menu,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useNotificationStore } from "@/store/notificationStore";
import { useNavigate } from "react-router-dom";
import { NotificationType, notificationTypes } from "@/hooks/useNotifications";

interface DashboardHeaderProps {
  onOpenMobileMenu?: () => void;
}

export function DashboardHeader({ onOpenMobileMenu }: DashboardHeaderProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("clients");

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifTab, setNotifTab] = useState("reservations");

  const [currentDate, setCurrentDate] = useState("");

  useEffect(() => {
    const now = new Date();
    const options: Intl.DateTimeFormatOptions = {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    };
    // Get date in French (e.g., "dimanche 26 janvier")
    const dateStr = now.toLocaleDateString("fr-FR", options);

    // Capitalize the first letter (French grammatical rule for dates)
    setCurrentDate(dateStr.charAt(0).toUpperCase() + dateStr.slice(1));
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      if (searchQuery.trim().length > 0) {
        setIsPopoverOpen(true);
        setActiveTab("clients"); // Reset to first tab on new search
      }
    }
  };

  const clearSearch = () => {
    setSearchQuery("");
    setIsPopoverOpen(false);
  };

  const navigate = useNavigate();
  const { notifications, unseenCountByType: unreadCountByType } =
    useNotificationStore();

  // Recent notifications by type for the tabs
  const getNotificationsByType = (type: string) => {
    if (type === "all") return notifications.slice(0, 10);
    return notifications.filter((n) => n.type === type).slice(0, 10);
  };

  const typeTabIcons: Record<string, React.ElementType> = {
    "new-account": CircleUser,
    "new-import": Package,
    "new-export": Truck,
    "new-request": HardHat,
    "new-return": HardHat,
    "stock-alert": TriangleAlert,
    "event-reminder": CalendarClock,
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {onOpenMobileMenu && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onOpenMobileMenu}
            className="shrink-0 lg:hidden"
            aria-label="Ouvrir le menu de navigation"
          >
            <Menu className="h-5 w-5" />
          </Button>
        )}

        {/* Search Section with Popover */}
        <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
          <PopoverTrigger asChild>
            <div className="group relative w-full max-w-[530px]">
             
            </div>
          </PopoverTrigger>

         
        </Popover>
      </div>

      {/* Actions */}
      <div className="flex shrink-0 items-center gap-2">
        <ThemeToggle />
        
        <div className="h-8 w-px bg-border mx-1 sm:mx-2" />
        <div className="text-right">
          <p className="hidden text-sm font-medium text-foreground sm:block">
            Welcome back
          </p>
          <p className="text-xs font-medium text-muted-foreground sm:font-normal">
            {currentDate}
          </p>
        </div>
      </div>
    </header>
  );
}
