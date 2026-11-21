import { jsx, jsxs } from "react/jsx-runtime";
import React, { useState, useEffect } from "react";
import {
  Search,
  Bell,
  Building,
  ChevronDown,
  ShieldCheck,
  LogOut,
  QrCode
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";
import { api } from "../services/api.js";
const Navbar = ({
  currentPath,
  onOpenSearch,
  onOpenNotifications,
  onNavigate,
  unreadCount,
  onUnreadCountChange
}) => {
  const { user, logout, switchRole } = useAuth();
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState([]);
  useEffect(() => {
    if (!user) return;
    const refreshUnreadCount = () => {
      api.getNotifications()
        .then((res) => onUnreadCountChange(res.unreadCount || 0))
        .catch((err) => console.error("Failed to refresh notification count", err));
    };
    refreshUnreadCount();
    api.getDemoUsers().then((res) => setDemoAccounts(res.demoAccounts || [])).catch(console.error);
    const interval = setInterval(refreshUnreadCount, 15e3);
    return () => clearInterval(interval);
  }, [user?.id, onUnreadCountChange]);
  const pathSegments = currentPath.split("/").filter(Boolean);
  const breadcrumbs = pathSegments.length > 0 ? pathSegments.map((seg, i) => {
    const title = seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, " ");
    return { title, path: "/" + pathSegments.slice(0, i + 1).join("/") };
  }) : [{ title: "Overview", path: "/dashboard" }];
  return /* @__PURE__ */ jsxs("header", { className: "h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shrink-0 z-30", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 text-xs", children: [
      /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-500", children: "AssetSphere" }),
      /* @__PURE__ */ jsx("span", { className: "text-slate-300", children: "/" }),
      breadcrumbs.map((b, idx) => /* @__PURE__ */ jsxs(React.Fragment, { children: [
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => onNavigate(b.path),
            className: `font-medium transition-colors hover:text-indigo-600 ${idx === breadcrumbs.length - 1 ? "text-slate-900 font-semibold" : "text-slate-500"}`,
            children: b.title
          }
        ),
        idx < breadcrumbs.length - 1 && /* @__PURE__ */ jsx("span", { className: "text-slate-300", children: "/" })
      ] }, b.path))
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
      /* @__PURE__ */ jsxs(
        "button",
        {
          onClick: onOpenSearch,
          className: "flex items-center gap-2 px-3 py-1.5 text-xs text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors w-56 justify-between group",
          children: [
            /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsx(Search, { className: "w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600" }),
              /* @__PURE__ */ jsx("span", { className: "truncate", children: "Search system..." })
            ] }),
            /* @__PURE__ */ jsx("kbd", { className: "px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-white border border-slate-200 rounded", children: "\u2318K" })
          ]
        }
      ),
      /* @__PURE__ */ jsx(
        "button",
        {
          onClick: () => onNavigate("/scanner"),
          title: "Open QR Scanner",
          className: "p-2 text-slate-600 hover:text-indigo-600 hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors",
          children: /* @__PURE__ */ jsx(QrCode, { className: "w-4 h-4" })
        }
      ),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200/80 rounded-lg text-slate-500", children: [
        /* @__PURE__ */ jsx(Building, { className: "w-3.5 h-3.5 text-indigo-600" }),
        /* @__PURE__ */ jsx("span", { children: "Chennai Plant" })
      ] }),
      /* @__PURE__ */ jsxs(
        "button",
        {
          onClick: onOpenNotifications,
          title: "Notifications",
          "aria-label": `Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`,
          className: "relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors",
          children: [
            /* @__PURE__ */ jsx(Bell, { className: "w-4 h-4" }),
            unreadCount > 0 && /* @__PURE__ */ jsx("span", { className: "absolute -top-1 -right-1 w-4 h-4 bg-indigo-600 text-white rounded-full text-[9px] font-bold flex items-center justify-center font-mono", children: unreadCount > 9 ? "9+" : unreadCount })
          ]
        }
      ),
      /* @__PURE__ */ jsxs("div", { className: "relative", children: [
        /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => setShowRoleMenu(!showRoleMenu),
            className: "flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-indigo-50 hover:bg-indigo-100/80 border border-indigo-200/80 rounded-lg transition-colors",
            children: [
              /* @__PURE__ */ jsx(ShieldCheck, { className: "w-3.5 h-3.5 text-indigo-700" }),
              /* @__PURE__ */ jsx("span", { children: user?.role }),
              /* @__PURE__ */ jsx(ChevronDown, { className: "w-3 h-3 text-indigo-700" })
            ]
          }
        ),
        showRoleMenu && /* @__PURE__ */ jsxs("div", { className: "absolute right-0 mt-1 w-72 bg-white rounded-xl shadow-xl border border-slate-200 p-2 z-40 animate-in fade-in zoom-in-95 duration-100", children: [
          /* @__PURE__ */ jsxs("div", { className: "px-2 py-1.5 border-b border-slate-100 mb-1 flex items-center justify-between", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold uppercase tracking-wider text-slate-400 block", children: "Active User" }),
              /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-900 block truncate", children: user?.email })
            ] }),
            /* @__PURE__ */ jsx("span", { className: "text-[10px] bg-indigo-50 text-indigo-700 font-medium px-1.5 py-0.5 rounded border border-indigo-200", children: "Demo RBAC" })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400", children: "1-Click Role Switch (Testing)" }),
          /* @__PURE__ */ jsx("div", { className: "space-y-1 max-h-60 overflow-y-auto", children: demoAccounts.map((acc) => /* @__PURE__ */ jsxs(
            "button",
            {
              onClick: () => {
                switchRole(acc.email, acc.pass);
                setShowRoleMenu(false);
              },
              className: `w-full p-2 text-left rounded-lg text-xs transition-colors flex items-center justify-between ${user?.email === acc.email ? "bg-indigo-600 text-white font-medium" : "hover:bg-slate-50 text-slate-700"}`,
              children: [
                /* @__PURE__ */ jsxs("div", { children: [
                  /* @__PURE__ */ jsx("span", { className: "font-semibold block", children: acc.role }),
                  /* @__PURE__ */ jsx("span", { className: `text-[10px] block ${user?.email === acc.email ? "text-indigo-200" : "text-slate-500"}`, children: acc.plant })
                ] }),
                user?.email === acc.email && /* @__PURE__ */ jsx("span", { className: "text-[10px] bg-indigo-700 px-1.5 py-0.5 rounded text-white", children: "Active" })
              ]
            },
            acc.email
          )) }),
          /* @__PURE__ */ jsx("div", { className: "border-t border-slate-100 mt-2 pt-1", children: /* @__PURE__ */ jsxs(
            "button",
            {
              onClick: () => {
                logout();
                setShowRoleMenu(false);
              },
              className: "w-full p-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-lg flex items-center gap-2 font-medium",
              children: [
                /* @__PURE__ */ jsx(LogOut, { className: "w-3.5 h-3.5" }),
                /* @__PURE__ */ jsx("span", { children: "Log out of session" })
              ]
            }
          ) })
        ] })
      ] })
    ] })
  ] });
};
export {
  Navbar
};
