import { jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  BarChart3,
  History,
  KeyRound,
  Laptop,
  Package,
  UserCheck,
  Users,
  Wrench
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";
import { api } from "../services/api.js";

const moduleGroups = [
  {
    id: "hardware-assets",
    name: "Hardware Assets",
    description: "Manage hardware inventory and lifecycle.",
    items: [
      { name: "Asset Inventory", description: "View and manage all hardware assets.", path: "/inventory", icon: Laptop, countKey: "totalAssets" },
      { name: "Available In Stock", description: "Browse assets ready for assignment.", path: "/in-stock", icon: Package, countKey: "availableAssets" },
      { name: "Assets In Use", description: "Review currently assigned assets.", path: "/in-use", icon: UserCheck, countKey: "assignedAssets" },
      { name: "Maintenance & Tickets", description: "Track maintenance work and tickets.", path: "/maintenance", icon: Wrench, countKey: "underMaintenanceAssets", roles: ["Admin", "IT Supporter", "IT Manager"] }
    ]
  },
  {
    id: "software-licenses",
    name: "Software Licenses",
    description: "Manage software licenses, seats, and renewals.",
    items: [
      { name: "License Dashboard", description: "Track total seats, used seats, available seats, and upcoming expiries.", path: "/licenses/dashboard", icon: BarChart3 },
      { name: "License Inventory", description: "Import and manage software name, license key, PO No, seats, and expiry date.", path: "/licenses/inventory", icon: KeyRound },
      { name: "Seat Assignments", description: "Assign and release seats while keeping used-seat totals in sync.", path: "/licenses/assignments", icon: UserCheck },
      { name: "Expiry & Renewals", description: "Review expiry dates and update renewal purchase-order details.", path: "/licenses/renewals", icon: History, roles: ["Admin", "IT Supporter", "IT Manager"] },
      { name: "License Reports", description: "Export the software, key status, PO, seat counts, and expiry register.", path: "/licenses/reports", icon: BarChart3, roles: ["Admin", "IT Supporter", "IT Manager"] }
    ]
  },
  {
    id: "administration",
    name: "Administration",
    description: "Manage people and review audit activity.",
    roles: ["Admin", "IT Supporter"],
    items: [
      { name: "RoleDesk", description: "Manage employee and custodian records.", path: "/employees", icon: Users, roles: ["Admin", "IT Supporter"] },
      { name: "Employ Desk", description: "Manage employee records; active user accounts are added automatically.", path: "/employ-desk", icon: Users, roles: ["Admin", "IT Supporter"] },
      { name: "Activity & Audit Logs", description: "Review system activity and audit history.", path: "/activity", icon: History, roles: ["Admin", "IT Supporter"] }
    ]
  }
];

const ModuleDashboard = ({ moduleId, onNavigate }) => {
  const { user } = useAuth();
  const [assetCounts, setAssetCounts] = useState(null);
  const [countsLoading, setCountsLoading] = useState(moduleId === "hardware-assets");
  const [countsError, setCountsError] = useState("");
  const group = moduleGroups.find((item) => item.id === moduleId);
  useEffect(() => {
    if (moduleId !== "hardware-assets") return undefined;
    let active = true;
    setCountsLoading(true);
    setCountsError("");
    api.getDashboardStats()
      .then((stats) => {
        if (active) setAssetCounts(stats.kpis);
      })
      .catch((error) => {
        console.error("Failed to load hardware dashboard counts:", error);
        if (active) setCountsError("Unable to load hardware dashboard counts.");
      })
      .finally(() => {
        if (active) setCountsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [moduleId]);
  if (!group || group.roles && user?.role !== "Admin" && !group.roles.includes(user?.role)) return null;
  const items = group.items.filter((item) =>
    !item.roles || user?.role === "Admin" || user && item.roles.includes(user.role)
  );

  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-8", children: [
    /* @__PURE__ */ jsxs("div", { className: "pb-3 border-b border-slate-200", children: [
      /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: group.name }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-1", children: group.description })
    ] }),
    countsError && /* @__PURE__ */ jsx("p", { role: "alert", className: "rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700", children: countsError }),
    /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 min-[850px]:grid-cols-3 gap-4", children: items.map((item) => {
          const ItemIcon = item.icon;
          return /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              "data-page-search-item": true,
              onClick: () => onNavigate(item.path),
              className: "group flex min-h-32 items-center gap-3 rounded-xl border-2 border-indigo-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-500 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-indigo-500",
              children: [
                /* @__PURE__ */ jsx("span", { className: "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600", children: /* @__PURE__ */ jsx(ItemIcon, { className: "h-5 w-5" }) }),
                /* @__PURE__ */ jsxs("span", { className: "min-w-0 flex-1", children: [
                /* @__PURE__ */ jsxs("span", { className: "flex items-center justify-between gap-1 text-sm font-semibold leading-5 text-slate-900", children: [
                  item.name,
                  /* @__PURE__ */ jsx(ArrowUpRight, { className: "h-5 w-5 shrink-0 text-slate-400 transition group-hover:text-indigo-600" })
                ] }),
                  /* @__PURE__ */ jsx("span", { className: "mt-1.5 block text-xs leading-4 text-slate-500", children: item.description })
                ] }),
                item.countKey && /* @__PURE__ */ jsxs("span", { className: "flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700", children: [
                  /* @__PURE__ */ jsx("span", {
                    "aria-label": `${item.name}: ${countsLoading ? "loading" : assetCounts?.[item.countKey] ?? "unavailable"} ${item.countLabel || "assets"}`,
                    className: "text-2xl font-extrabold leading-none tabular-nums",
                    children: countsLoading ? "…" : assetCounts?.[item.countKey] ?? "—"
                  }),
                  /* @__PURE__ */ jsx("span", { className: "mt-1 text-[10px] font-medium", children: item.countLabel || "assets" })
                ] })
              ]
            },
            item.path
          );
        }) })
  ] });
};

export { ModuleDashboard };
