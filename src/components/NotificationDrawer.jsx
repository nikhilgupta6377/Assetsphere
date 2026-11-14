import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import { X, Bell, Check, Info, AlertTriangle, AlertCircle, CheckCircle } from "lucide-react";
import { api } from "../services/api.js";
const NotificationDrawer = ({ isOpen, onClose, onNavigate }) => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.getNotifications();
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch (err) {
      console.error("Failed to load notifications", err);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (isOpen) {
      fetchNotifications();
    }
  }, [isOpen]);
  if (!isOpen) return null;
  const handleMarkAsRead = async (id, e) => {
    e.stopPropagation();
    try {
      await api.markNotificationRead(id);
      setNotifications(
        (prev) => prev.map((n) => n.id === id ? { ...n, is_read: 1 } : n)
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      console.error(err);
    }
  };
  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
      setUnreadCount(0);
    } catch (err) {
      console.error(err);
    }
  };
  const handleItemClick = (n) => {
    if (!n.is_read) {
      api.markNotificationRead(n.id);
    }
    if (n.link) {
      onNavigate(n.link.replace(/#plant-chennai$/, ""));
      onClose();
    }
  };
  return /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-xs", children: /* @__PURE__ */ jsx("div", { className: "absolute inset-y-0 right-0 max-w-full flex pl-10", children: /* @__PURE__ */ jsxs("div", { className: "w-screen max-w-sm bg-white shadow-2xl border-l border-slate-200 flex flex-col animate-in slide-in-from-right duration-200", children: [
    /* @__PURE__ */ jsxs("div", { className: "p-4 border-b border-slate-200 flex items-center justify-between", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsx(Bell, { className: "w-4 h-4 text-indigo-600" }),
        /* @__PURE__ */ jsx("h3", { className: "text-sm font-semibold text-slate-900", children: "Notifications" }),
        unreadCount > 0 && /* @__PURE__ */ jsx("span", { className: "px-1.5 py-0.5 text-[10px] font-bold text-white bg-indigo-600 rounded-full font-mono", children: unreadCount })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        unreadCount > 0 && /* @__PURE__ */ jsx(
          "button",
          {
            onClick: handleMarkAllRead,
            className: "text-xs text-indigo-600 hover:text-indigo-800 font-medium",
            children: "Mark all read"
          }
        ),
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: onClose,
            className: "p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100",
            children: /* @__PURE__ */ jsx(X, { className: "w-4 h-4" })
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-y-auto divide-y divide-slate-100", children: [
      loading && /* @__PURE__ */ jsx("div", { className: "p-8 text-center text-xs text-slate-400", children: "Loading notifications..." }),
      !loading && notifications.length === 0 && /* @__PURE__ */ jsx("div", { className: "p-8 text-center text-xs text-slate-400", children: "No notifications available." }),
      !loading && notifications.map((n) => {
        let Icon = Info;
        let iconClass = "text-blue-500 bg-blue-50";
        if (n.type === "alert") {
          Icon = AlertCircle;
          iconClass = "text-rose-500 bg-rose-50";
        } else if (n.type === "warning") {
          Icon = AlertTriangle;
          iconClass = "text-amber-500 bg-amber-50";
        } else if (n.type === "success") {
          Icon = CheckCircle;
          iconClass = "text-emerald-500 bg-emerald-50";
        }
        return /* @__PURE__ */ jsxs(
          "div",
          {
            onClick: () => handleItemClick(n),
            className: `p-3.5 flex items-start gap-3 hover:bg-slate-50 transition-colors cursor-pointer ${n.is_read ? "opacity-70" : "bg-indigo-50/20"}`,
            children: [
              /* @__PURE__ */ jsx("div", { className: `p-2 rounded-lg shrink-0 ${iconClass}`, children: /* @__PURE__ */ jsx(Icon, { className: "w-4 h-4" }) }),
              /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
                /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-1", children: [
                  /* @__PURE__ */ jsx("h4", { className: "text-xs font-semibold text-slate-900 truncate", children: n.title }),
                  !n.is_read && /* @__PURE__ */ jsx(
                    "button",
                    {
                      onClick: (e) => handleMarkAsRead(n.id, e),
                      title: "Mark as read",
                      className: "p-1 text-slate-400 hover:text-indigo-600 rounded",
                      children: /* @__PURE__ */ jsx(Check, { className: "w-3.5 h-3.5" })
                    }
                  )
                ] }),
                /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 mt-0.5 line-clamp-2 leading-relaxed", children: n.message }),
                /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 block mt-1 font-mono", children: n.created_at })
              ] })
            ]
          },
          n.id
        );
      })
    ] })
  ] }) }) });
};
export {
  NotificationDrawer
};
