import { jsx, jsxs } from "react/jsx-runtime";
import React, { useState, useEffect } from "react";
import {
  Search,
  Bell,
  Building,
  ChevronDown,
  ShieldCheck,
  LogOut,
  QrCode,
  KeyRound,
  X
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";
import { api } from "../services/api.js";
const Navbar = ({
  currentPath,
  searchQuery,
  onSearchQueryChange,
  onOpenNotifications,
  onNavigate,
  unreadCount,
  onUnreadCountChange
}) => {
  const { user, logout } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current_password: "", new_password: "", confirm_password: "" });
  const [passwordError, setPasswordError] = useState("");
  const [passwordNotice, setPasswordNotice] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const handlePasswordChange = async (event) => {
    event.preventDefault();
    setPasswordError("");
    setPasswordNotice("");
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    setSavingPassword(true);
    try {
      const response = await api.changePassword(passwordForm);
      setPasswordForm({ current_password: "", new_password: "", confirm_password: "" });
      setPasswordNotice(response.message || "Password changed successfully.");
    } catch (error) {
      setPasswordError(error.message || "Unable to change password.");
    } finally {
      setSavingPassword(false);
    }
  };
  const closePasswordDialog = () => {
    if (savingPassword) return;
    setShowPasswordDialog(false);
    setPasswordForm({ current_password: "", new_password: "", confirm_password: "" });
    setPasswordError("");
    setPasswordNotice("");
  };
  useEffect(() => {
    if (!user) return;
    const refreshUnreadCount = () => {
      api.getNotifications()
        .then((res) => onUnreadCountChange(res.unreadCount || 0))
        .catch((err) => console.error("Failed to refresh notification count", err));
    };
    refreshUnreadCount();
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
      /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2 px-3 py-1.5 text-xs text-slate-400 bg-slate-50 border border-slate-200 rounded-lg w-56 group focus-within:ring-2 focus-within:ring-indigo-500", children: [
        /* @__PURE__ */ jsx(Search, { className: "w-3.5 h-3.5 shrink-0 text-slate-400 group-focus-within:text-indigo-600" }),
        /* @__PURE__ */ jsx("input", {
          type: "search",
          value: searchQuery,
          onChange: (event) => onSearchQueryChange(event.target.value),
          placeholder: "Search this page...",
          "aria-label": "Search the current page",
          className: "min-w-0 flex-1 bg-transparent text-xs text-slate-700 placeholder-slate-400 focus:outline-none"
        }),
        /* @__PURE__ */ jsx("kbd", { className: "shrink-0 px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-white border border-slate-200 rounded", children: "Ctrl K" })
      ] }),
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
            onClick: () => setShowUserMenu(!showUserMenu),
            className: "flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-indigo-50 hover:bg-indigo-100/80 border border-indigo-200/80 rounded-lg transition-colors",
            children: [
              /* @__PURE__ */ jsx(ShieldCheck, { className: "w-3.5 h-3.5 text-indigo-700" }),
              /* @__PURE__ */ jsx("span", { children: user?.role }),
              /* @__PURE__ */ jsx(ChevronDown, { className: "w-3 h-3 text-indigo-700" })
            ]
          }
        ),
        showUserMenu && /* @__PURE__ */ jsxs("div", { className: "absolute right-0 mt-1 w-72 bg-white rounded-xl shadow-xl border border-slate-200 p-2 z-40 animate-in fade-in zoom-in-95 duration-100", children: [
          /* @__PURE__ */ jsxs("div", { className: "px-2 py-1.5 border-b border-slate-100 mb-1 flex items-center justify-between", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold uppercase tracking-wider text-slate-400 block", children: "Active User" }),
              /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-900 block truncate", children: user?.email || user?.employee_id })
            ] }),
          ] }),
          /* @__PURE__ */ jsx("button", {
            type: "button",
            onClick: () => {
              setShowUserMenu(false);
              setPasswordError("");
              setPasswordNotice("");
              setShowPasswordDialog(true);
            },
            className: "w-full p-1.5 text-xs text-slate-700 hover:bg-indigo-50 rounded-lg flex items-center gap-2 font-medium",
            children: [
              /* @__PURE__ */ jsx(KeyRound, { className: "w-3.5 h-3.5 text-indigo-600" }),
              /* @__PURE__ */ jsx("span", { children: "Change password" })
            ]
          }),
          /* @__PURE__ */ jsx("div", { className: "border-t border-slate-100 mt-2 pt-1", children: /* @__PURE__ */ jsxs(
            "button",
            {
              onClick: () => {
                logout();
                setShowUserMenu(false);
              },
              className: "w-full p-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-lg flex items-center gap-2 font-medium",
              children: [
                /* @__PURE__ */ jsx(LogOut, { className: "w-3.5 h-3.5" }),
                /* @__PURE__ */ jsx("span", { children: "Log out of session" })
              ]
            }
          ) })
        ] })
      ] }),
      showPasswordDialog && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4", children: /* @__PURE__ */ jsxs("div", { role: "dialog", "aria-modal": "true", "aria-labelledby": "change-password-heading", className: "w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("h2", { id: "change-password-heading", className: "text-lg font-bold text-slate-900", children: "Change password" }),
            /* @__PURE__ */ jsx("p", { className: "mt-1 text-sm text-slate-500", children: "Use at least 12 characters." })
          ] }),
          /* @__PURE__ */ jsx("button", { type: "button", onClick: closePasswordDialog, disabled: savingPassword, "aria-label": "Close password dialog", className: "rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 disabled:opacity-50", children: /* @__PURE__ */ jsx(X, { className: "h-5 w-5" }) })
        ] }),
        /* @__PURE__ */ jsxs("form", { onSubmit: handlePasswordChange, className: "mt-5 space-y-4", children: [
          /* @__PURE__ */ jsxs("label", { className: "block space-y-1.5 text-sm font-medium text-slate-700", children: [
            "Current password",
            /* @__PURE__ */ jsx("input", { type: "password", required: true, autoComplete: "current-password", value: passwordForm.current_password, onChange: (event) => setPasswordForm({ ...passwordForm, current_password: event.target.value }), className: "w-full rounded-lg border border-slate-300 px-3 py-2 font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" })
          ] }),
          /* @__PURE__ */ jsxs("label", { className: "block space-y-1.5 text-sm font-medium text-slate-700", children: [
            "New password",
            /* @__PURE__ */ jsx("input", { type: "password", required: true, minLength: 12, autoComplete: "new-password", value: passwordForm.new_password, onChange: (event) => setPasswordForm({ ...passwordForm, new_password: event.target.value }), className: "w-full rounded-lg border border-slate-300 px-3 py-2 font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" })
          ] }),
          /* @__PURE__ */ jsxs("label", { className: "block space-y-1.5 text-sm font-medium text-slate-700", children: [
            "Confirm new password",
            /* @__PURE__ */ jsx("input", { type: "password", required: true, minLength: 12, autoComplete: "new-password", value: passwordForm.confirm_password, onChange: (event) => setPasswordForm({ ...passwordForm, confirm_password: event.target.value }), className: "w-full rounded-lg border border-slate-300 px-3 py-2 font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" })
          ] }),
          passwordError && /* @__PURE__ */ jsx("p", { role: "alert", className: "text-sm text-rose-600", children: passwordError }),
          passwordNotice && /* @__PURE__ */ jsx("p", { role: "status", className: "text-sm text-emerald-700", children: passwordNotice }),
          /* @__PURE__ */ jsxs("div", { className: "flex justify-end gap-2 border-t border-slate-100 pt-4", children: [
            /* @__PURE__ */ jsx("button", { type: "button", onClick: closePasswordDialog, disabled: savingPassword, className: "rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100", children: "Cancel" }),
            /* @__PURE__ */ jsx("button", { type: "submit", disabled: savingPassword, className: "rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50", children: savingPassword ? "Saving..." : "Update password" })
          ] })
        ] })
      ] }) })
    ] })
  ] });
};
export {
  Navbar
};
