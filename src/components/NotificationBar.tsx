import { useState, useEffect, useRef } from "react";
import { notificationsApi } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { playNotificationChime } from "@/lib/notificationSound";
import { Bell, CheckCheck, Info, AlertTriangle, Gift, Megaphone, X, Video } from "lucide-react";

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  link: string;
  created_at: string;
}

const typeIcons: Record<string, any> = {
  info: Info,
  warning: AlertTriangle,
  success: Info,
  promo: Gift,
  announcement: Megaphone,
  live: Video,
};
const typeColors: Record<string, string> = {
  info: "bg-primary/10 text-primary",
  warning: "bg-accent/10 text-accent",
  success: "bg-green-500/10 text-green-600",
  promo: "bg-purple-500/10 text-purple-600",
  announcement: "bg-cyan/10 text-cyan",
  live: "bg-destructive/10 text-destructive",
};

function rowId(n: Notification & { _id?: string }) {
  return String(n.id || n._id || "");
}

export default function NotificationBar() {
  const { user, profile } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const prevUnreadRef = useRef<number | null>(null);
  const soundBootRef = useRef(false);

  async function fetchNotifications() {
    try {
      const data = await notificationsApi.getMy();
      if (!data) return;
      const mapped = (data as Record<string, unknown>[]).map((raw) => ({
        id: String(raw.id ?? raw._id ?? ""),
        title: String(raw.title ?? ""),
        message: String(raw.message ?? ""),
        type: String(raw.type ?? "info"),
        is_read: Boolean(raw.is_read),
        link: String(raw.link ?? ""),
        created_at: String(raw.created_at ?? raw.createdAt ?? ""),
      }));
      setNotifications(mapped);
      const unread = mapped.filter((n) => !n.is_read).length;
      if (soundBootRef.current && profile?.notification_sound_enabled !== false) {
        const prev = prevUnreadRef.current;
        if (prev !== null && unread > prev) playNotificationChime();
      }
      soundBootRef.current = true;
      prevUnreadRef.current = unread;
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      prevUnreadRef.current = null;
      soundBootRef.current = false;
      return;
    }
    void fetchNotifications();
    const t = setInterval(() => void fetchNotifications(), 30000);
    return () => clearInterval(t);
  }, [user, profile?.notification_sound_enabled]);

  async function markAsRead(id: string) {
    try {
      await notificationsApi.markRead(id);
      setNotifications((prev) => prev.map((n) => (rowId(n) === id ? { ...n, is_read: true } : n)));
    } catch {
      /* ignore */
    }
  }

  async function markAllRead() {
    try {
      await notificationsApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      prevUnreadRef.current = 0;
    } catch {
      /* ignore */
    }
  }

  function timeAgo(dateStr: string) {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(dateStr).toLocaleDateString("en-IN", { dateStyle: "medium" });
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const filteredNotifs = filter === "unread" ? notifications.filter((n) => !n.is_read) : notifications;

  if (!user) return null;

  return (
    <div className="relative">
      <button type="button" onClick={() => setIsOpen(!isOpen)} className="relative p-2 rounded-xl hover:bg-muted transition-colors">
        <Bell size={20} className="text-foreground" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/10 backdrop-blur-[1px]" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 top-12 w-[420px] max-h-[75vh] bg-card rounded-2xl border border-border shadow-2xl z-50 overflow-hidden">
            <div className="p-4 border-b border-border">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-heading text-lg font-bold text-foreground flex items-center gap-2">
                  <Bell size={18} className="text-primary" /> Notifications
                </h3>
                <button type="button" onClick={() => setIsOpen(false)} className="p-1.5 hover:bg-muted rounded-lg">
                  <X size={16} className="text-muted-foreground" />
                </button>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex gap-1 bg-muted rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => setFilter("all")}
                    className={`text-xs font-sans font-medium px-3 py-1.5 rounded-md transition-all ${
                      filter === "all" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                    }`}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter("unread")}
                    className={`text-xs font-sans font-medium px-3 py-1.5 rounded-md transition-all ${
                      filter === "unread" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                    }`}
                  >
                    Unread ({unreadCount})
                  </button>
                </div>
                {unreadCount > 0 && (
                  <button type="button" onClick={markAllRead} className="text-xs text-primary hover:text-primary/80 font-medium flex items-center gap-1">
                    <CheckCheck size={13} /> Mark read
                  </button>
                )}
              </div>
            </div>
            <div className="overflow-y-auto max-h-[55vh]">
              {filteredNotifs.length === 0 ? (
                <div className="p-10 text-center">
                  <Bell size={24} className="text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No notifications</p>
                </div>
              ) : (
                filteredNotifs.map((notif) => {
                  const Icon = typeIcons[notif.type] || Info;
                  const color = typeColors[notif.type] || typeColors.info;
                  const nid = rowId(notif);
                  return (
                    <div
                      key={nid}
                      role="button"
                      tabIndex={0}
                      onClick={() => !notif.is_read && markAsRead(nid)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !notif.is_read) void markAsRead(nid);
                      }}
                      className={`flex items-start gap-3 px-4 py-3.5 border-b border-border/30 cursor-pointer hover:bg-muted/50 ${
                        !notif.is_read ? "bg-primary/[0.04]" : ""
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
                        <Icon size={18} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`font-sans text-sm text-foreground ${!notif.is_read ? "font-bold" : "font-medium"}`}>{notif.title}</p>
                        <p className="font-sans text-xs text-muted-foreground mt-0.5 line-clamp-2">{notif.message}</p>
                        <span className="font-sans text-[10px] text-muted-foreground">{timeAgo(notif.created_at)}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
