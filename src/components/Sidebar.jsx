import { jsx, jsxs } from "react/jsx-runtime";
import {
  LayoutDashboard,
  Shield,
  LogOut,
  Monitor,
  ShieldCheck,
  UserRound
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";
const Sidebar = ({ currentPath, onNavigate }) => {
  const { user, logout } = useAuth();
  return /* @__PURE__ */ jsxs("aside", { className: "w-64 bg-slate-950 text-slate-300 flex flex-col shrink-0 border-r border-slate-900 select-none", children: [
    /* @__PURE__ */ jsxs("div", { className: "h-16 flex items-center px-4 border-b border-slate-800/80 gap-3", children: [
      /* @__PURE__ */ jsx("div", { className: "w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-blue-500 flex items-center justify-center text-white shadow-md shadow-indigo-600/30 shrink-0", children: /* @__PURE__ */ jsx(Shield, { className: "w-5 h-5" }) }),
      /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5", children: [
          /* @__PURE__ */ jsx("span", { className: "font-bold text-white text-base tracking-tight truncate", children: "AssetSphere" }),
          /* @__PURE__ */ jsx("span", { className: "text-[9px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold px-1.5 py-0.2 rounded font-mono", children: "ENTERPRISE" })
        ] }),
        /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 block truncate font-medium", children: "Assets & Software Management" })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-y-auto px-3 py-3 space-y-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
        /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => onNavigate("/dashboard"),
            className: `w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all group ${currentPath === "/dashboard" || currentPath === "/" ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/30 font-semibold" : "text-slate-300 hover:text-white hover:bg-slate-900"}`,
            children: [
              /* @__PURE__ */ jsx(
                LayoutDashboard,
                {
                  className: `w-4 h-4 shrink-0 transition-colors ${currentPath === "/dashboard" || currentPath === "/" ? "text-white" : "text-slate-400 group-hover:text-slate-200"}`
                }
              ),
              /* @__PURE__ */ jsx("span", { className: "truncate flex-1 text-left", children: "Overall Dashboard" }),
              (currentPath === "/dashboard" || currentPath === "/") && /* @__PURE__ */ jsx("span", { className: "w-1.5 h-1.5 rounded-full bg-white shrink-0" })
            ]
          }
        ),
        /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => onNavigate("/hardware-assets"),
            className: `w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all group ${["/inventory", "/in-stock", "/in-use", "/maintenance", "/reports"].some((path) => currentPath.startsWith(path)) || currentPath === "/hardware-assets" ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/30 font-semibold" : "text-slate-300 hover:text-white hover:bg-slate-900"}`,
            children: [
              /* @__PURE__ */ jsx(
                Monitor,
                {
                  className: `w-4 h-4 shrink-0 transition-colors ${["/inventory", "/in-stock", "/in-use", "/maintenance", "/reports"].some((path) => currentPath.startsWith(path)) || currentPath === "/hardware-assets" ? "text-white" : "text-slate-400 group-hover:text-slate-200"}`
                }
              ),
              /* @__PURE__ */ jsx("span", { className: "truncate flex-1 text-left", children: "Hardware Asset" }),
              (["/inventory", "/in-stock", "/in-use", "/maintenance", "/reports"].some((path) => currentPath.startsWith(path)) || currentPath === "/hardware-assets") && /* @__PURE__ */ jsx("span", { className: "w-1.5 h-1.5 rounded-full bg-white shrink-0" })
            ]
          }
        ),
        /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => onNavigate("/software-licenses"),
            className: `w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all group ${currentPath.startsWith("/licenses") || currentPath === "/software-licenses" ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/30 font-semibold" : "text-slate-300 hover:text-white hover:bg-slate-900"}`,
            children: [
              /* @__PURE__ */ jsx(
                ShieldCheck,
                {
                  className: `w-4 h-4 shrink-0 transition-colors ${currentPath.startsWith("/licenses") || currentPath === "/software-licenses" ? "text-white" : "text-slate-400 group-hover:text-slate-200"}`
                }
              ),
              /* @__PURE__ */ jsx("span", { className: "truncate flex-1 text-left", children: "Software Lic." }),
              (currentPath.startsWith("/licenses") || currentPath === "/software-licenses") && /* @__PURE__ */ jsx("span", { className: "w-1.5 h-1.5 rounded-full bg-white shrink-0" })
            ]
          }
        ),
        (["Admin", "IT Supporter"].includes(user?.role || "")) && /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => onNavigate("/administration"),
            className: `w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all group ${["/employees", "/employ-desk", "/activity", "/settings"].some((path) => currentPath.startsWith(path)) || currentPath === "/administration" ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/30 font-semibold" : "text-slate-300 hover:text-white hover:bg-slate-900"}`,
            children: [
              /* @__PURE__ */ jsx(
                UserRound,
                {
                  className: `w-4 h-4 shrink-0 transition-colors ${["/employees", "/employ-desk", "/activity", "/settings"].some((path) => currentPath.startsWith(path)) || currentPath === "/administration" ? "text-white" : "text-slate-400 group-hover:text-slate-200"}`
                }
              ),
              /* @__PURE__ */ jsx("span", { className: "truncate flex-1 text-left", children: "Administration" }),
              (["/employees", "/employ-desk", "/activity", "/settings"].some((path) => currentPath.startsWith(path)) || currentPath === "/administration") && /* @__PURE__ */ jsx("span", { className: "w-1.5 h-1.5 rounded-full bg-white shrink-0" })
            ]
          }
        )
      ] }),
    ] }),
    /* @__PURE__ */ jsx("div", { className: "p-3 border-t border-slate-900 bg-slate-950/80", children: /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between p-2 rounded-lg bg-slate-900/80 border border-slate-800", children: [
      /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex items-center gap-2.5", children: [
        /* @__PURE__ */ jsx("div", { className: "w-8 h-8 rounded-full bg-indigo-950 border border-indigo-700/50 text-indigo-300 flex items-center justify-center text-xs font-bold shrink-0", children: user?.full_name?.charAt(0) || "U" }),
        /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
          /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-white block truncate", children: user?.full_name }),
          /* @__PURE__ */ jsx("span", { className: "text-[10px] text-indigo-400 block truncate font-medium", children: user?.role })
        ] })
      ] }),
      /* @__PURE__ */ jsx(
        "button",
        {
          onClick: logout,
          title: "Log Out",
          className: "p-1.5 text-slate-400 hover:text-rose-400 rounded-md hover:bg-slate-800 transition-colors",
          children: /* @__PURE__ */ jsx(LogOut, { className: "w-4 h-4" })
        }
      )
    ] }) })
  ] });
};
export {
  Sidebar
};
