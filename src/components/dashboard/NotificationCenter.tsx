import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Bell,
  HandHelping,
  AlertTriangle,
  Frown,
  Check,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ko } from "date-fns/locale";

export type NotificationType = "sos" | "frustrated" | "flagged";

export interface Notification {
  id: string;
  type: NotificationType;
  studentId: string;
  studentName: string;
  message: string;
  timestamp: Date;
  isRead: boolean;
}

interface NotificationCenterProps {
  notifications: Notification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClickNotification: (notification: Notification) => void;
}

const TYPE_CONFIG: Record<NotificationType, {
  icon: typeof HandHelping;
  label: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
}> = {
  sos: {
    icon: HandHelping,
    label: "SOS 도움 요청",
    bgColor: "bg-warning/10",
    textColor: "text-warning",
    borderColor: "border-warning/20",
  },
  frustrated: {
    icon: Frown,
    label: "좌절 감지",
    bgColor: "bg-destructive/10",
    textColor: "text-destructive",
    borderColor: "border-destructive/20",
  },
  flagged: {
    icon: AlertTriangle,
    label: "금칙어 감지",
    bgColor: "bg-orange-500/10",
    textColor: "text-orange-600",
    borderColor: "border-orange-500/20",
  },
};

export function NotificationCenter({
  notifications,
  onMarkRead,
  onMarkAllRead,
  onClickNotification,
}: NotificationCenterProps) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<NotificationType | "all">("all");
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const filtered =
    filter === "all"
      ? notifications
      : notifications.filter((n) => n.type === filter);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* @ts-ignore */}
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="relative gap-2 mb-2"
        >
          <Bell className="h-4 w-4" />
          알림
          {unreadCount > 0 && (
            <Badge className="absolute -top-2 -right-2 h-5 min-w-5 flex items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[10px] px-1.5 animate-bounce">
              {unreadCount > 99 ? "99+" : unreadCount}
            </Badge>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[80vh] rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold flex items-center gap-2">
            <Bell className="h-5 w-5 text-primary" />
            실시간 알림 센터
            {unreadCount > 0 && (
              <Badge variant="secondary" className="text-xs">
                {unreadCount}개 미확인
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>
        {/* Filter tabs & Actions */}
        <div className="flex items-center justify-between pb-2">
          <div className="flex gap-1.5">
            {(
              [
                { key: "all" as const, label: "전체" },
                { key: "sos" as const, label: "SOS" },
                { key: "frustrated" as const, label: "좌절" },
                { key: "flagged" as const, label: "금칙어" },
              ] as const
            ).map((f) => (
              <Badge
                key={f.key}
                variant={filter === f.key ? "default" : "outline"}
                className={`cursor-pointer transition-all text-xs px-3 py-1 rounded-lg ${
                  filter === f.key
                    ? "gradient-bg text-white border-0"
                    : "hover:border-primary/30"
                }`}
                onClick={() => setFilter(f.key)}
              >
                {f.label}
                {f.key !== "all" && (
                  <span className="ml-1 opacity-60">
                    {notifications.filter((n) => n.type === f.key).length}
                  </span>
                )}
              </Badge>
            ))}
          </div>
          
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-muted-foreground h-7"
              onClick={onMarkAllRead}
            >
              <Check className="mr-1 h-3 w-3" />
              모두 읽음
            </Button>
          )}
        </div>

        {/* Notification list */}
        <ScrollArea className="max-h-[50vh]">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Bell className="h-12 w-12 text-muted-foreground/20 mb-3" />
              <p className="text-sm text-muted-foreground">알림이 없습니다</p>
              <p className="text-xs text-muted-foreground mt-1">
                SOS, 좌절, 금칙어 알림이 여기에 표시됩니다
              </p>
            </div>
          ) : (
            <div className="space-y-2 pr-3">
              {filtered.map((notification) => {
                const config = TYPE_CONFIG[notification.type];
                const Icon = config.icon;
                return (
                  <button
                    key={notification.id}
                    onClick={() => {
                      onMarkRead(notification.id);
                      onClickNotification(notification);
                      setOpen(false);
                    }}
                    className={`w-full text-left rounded-xl p-3 border transition-all hover:shadow-sm ${
                      notification.isRead
                        ? "bg-card border-border/40 opacity-60"
                        : `${config.bgColor} ${config.borderColor} border`
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`h-8 w-8 shrink-0 rounded-lg flex items-center justify-center ${config.bgColor}`}
                      >
                        <Icon className={`h-4 w-4 ${config.textColor}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold">
                            {notification.studentName}
                          </span>
                          <Badge
                            variant="outline"
                            className={`text-[10px] px-1.5 ${config.textColor} ${config.borderColor}`}
                          >
                            {config.label}
                          </Badge>
                          {!notification.isRead && (
                            <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                          {notification.message}
                        </p>
                        <p className="text-[10px] text-muted-foreground/60 mt-1">
                          {formatDistanceToNow(notification.timestamp, {
                            addSuffix: true,
                            locale: ko,
                          })}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
