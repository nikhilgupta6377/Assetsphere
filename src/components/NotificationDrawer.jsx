import { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  Check,
  CheckCircle,
  Info,
  X
} from "lucide-react";
import { api } from "../services/api.js";

const iconStyles = {
  alert: { Icon: AlertCircle, className: "text-rose-500 bg-rose-50" },
  warning: { Icon: AlertTriangle, className: "text-amber-500 bg-amber-50" },
  success: { Icon: CheckCircle, className: "text-emerald-500 bg-emerald-50" },
  info: { Icon: Info, className: "text-blue-500 bg-blue-50" }
};

function notificationPath(link) {
  const path = link.split("#")[0];
  return /^\/requests\/[^/]+$/.test(path) ? "/requests" : path;
}

function formatCreatedAt(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export function NotificationDrawer({
  isOpen,
  onClose,
  onNavigate,
  onUnreadCountChange
}) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    setLoading(true);
    setError("");
    api.getNotifications()
      .then((response) => {
        if (!active) return;
        const items = response.notifications ?? [];
        const count = response.unreadCount ?? 0;
        setNotifications(items);
        setUnreadCount(count);
        onUnreadCountChange(count);
      })
      .catch((requestError) => {
        if (!active) return;
        console.error("Failed to load notifications", requestError);
        setError("Notifications could not be loaded. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, onUnreadCountChange]);

  if (!isOpen) return null;

  const updateUnreadCount = (count) => {
    const nextCount = Math.max(0, count);
    setUnreadCount(nextCount);
    onUnreadCountChange(nextCount);
  };

  const handleMarkAsRead = async (id, event) => {
    event.stopPropagation();
    const notification = notifications.find((item) => item.id === id);
    if (!notification || notification.is_read) return;

    try {
      await api.markNotificationRead(id);
      setNotifications((items) =>
        items.map((item) => item.id === id ? { ...item, is_read: true } : item)
      );
      updateUnreadCount(unreadCount - 1);
      setError("");
    } catch (requestError) {
      console.error("Failed to mark notification as read", requestError);
      setError("Could not mark this notification as read. Please try again.");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((items) => items.map((item) => ({ ...item, is_read: true })));
      updateUnreadCount(0);
      setError("");
    } catch (requestError) {
      console.error("Failed to mark all notifications as read", requestError);
      setError("Could not mark notifications as read. Please try again.");
    }
  };

  const handleItemClick = async (notification) => {
    if (!notification.is_read) {
      try {
        await api.markNotificationRead(notification.id);
        setNotifications((items) =>
          items.map((item) =>
            item.id === notification.id ? { ...item, is_read: true } : item
          )
        );
        updateUnreadCount(unreadCount - 1);
      } catch (requestError) {
        console.error("Failed to mark notification as read", requestError);
        setError("Could not mark this notification as read. Please try again.");
        return;
      }
    }

    if (notification.link) {
      onNavigate(notificationPath(notification.link));
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="notification-title"
        className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col border-l border-slate-200 bg-white shadow-2xl animate-in slide-in-from-right duration-200"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-slate-200 p-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-indigo-600" />
            <h2 id="notification-title" className="text-sm font-semibold text-slate-900">
              Notifications
            </h2>
            {unreadCount > 0 && (
              <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
              >
                Mark all read
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {error && (
          <p role="alert" className="border-b border-rose-100 bg-rose-50 px-4 py-2 text-xs text-rose-700">
            {error}
          </p>
        )}

        <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
          {loading && (
            <p className="p-8 text-center text-xs text-slate-400">Loading notifications...</p>
          )}
          {!loading && !error && notifications.length === 0 && (
            <p className="p-8 text-center text-xs text-slate-400">You’re all caught up.</p>
          )}
          {!loading && notifications.map((notification) => {
            const { Icon, className } = iconStyles[notification.type] ?? iconStyles.info;
            return (
              <article
                key={notification.id}
                onClick={() => handleItemClick(notification)}
                className={`flex cursor-pointer items-start gap-3 p-3.5 transition-colors hover:bg-slate-50 ${
                  notification.is_read ? "opacity-70" : "bg-indigo-50/20"
                }`}
              >
                <span className={`shrink-0 rounded-lg p-2 ${className}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="truncate text-xs font-semibold text-slate-900">
                      {notification.title}
                    </h3>
                    {!notification.is_read && (
                      <button
                        type="button"
                        onClick={(event) => handleMarkAsRead(notification.id, event)}
                        aria-label="Mark as read"
                        title="Mark as read"
                        className="rounded p-1 text-slate-400 hover:text-indigo-600"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {notification.message}
                  </p>
                  <time
                    dateTime={notification.created_at}
                    className="mt-1 block text-[10px] text-slate-400"
                  >
                    {formatCreatedAt(notification.created_at)}
                  </time>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
