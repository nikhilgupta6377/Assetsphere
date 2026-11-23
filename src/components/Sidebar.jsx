import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Package,
  UserCheck,
  QrCode,
  MapPin,
  Wrench,
  ShoppingBag,
  BarChart3,
  Users,
  Building2,
  FolderTree,
  History,
  Settings,
  Shield,
  LogOut,
  ChevronRight,
  ChevronDown,
  KeyRound,
  SlidersHorizontal,
  Laptop
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";
const Sidebar = ({ currentPath, onNavigate }) => {
  const { user, logout } = useAuth();
  const [openSections, setOpenSections] = useState(() => ({
    assets: ["/inventory", "/in-stock", "/in-use", "/assignments", "/maintenance", "/procurement", "/reports"].some((p) => currentPath.startsWith(p)),
    licenses: currentPath.startsWith("/licenses"),
    admin: ["/locations", "/employees", "/vendors", "/categories", "/activity", "/settings"].some((p) => currentPath.startsWith(p))
  }));
  useEffect(() => {
    if (["/inventory", "/in-stock", "/in-use", "/assignments", "/maintenance", "/procurement", "/reports"].some((p) => currentPath.startsWith(p))) {
      setOpenSections((prev) => ({ ...prev, assets: true }));
    } else if (currentPath.startsWith("/licenses")) {
      setOpenSections((prev) => ({ ...prev, licenses: true }));
    } else if (["/locations", "/employees", "/vendors", "/categories", "/activity", "/settings"].some((p) => currentPath.startsWith(p))) {
      setOpenSections((prev) => ({ ...prev, admin: true }));
    }
  }, [currentPath]);
  const toggleSection = (sectionId) => {
    setOpenSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId]
    }));
  };

const assetGroup = {
  id: "assets",
  name: "Hardware Assets",
  icon: Package,
  items: [
    { id: "asset-inventory", name: "Asset Inventory", path: "/inventory", icon: Laptop },
    { id: "asset-in-stock", name: "Available In Stock", path: "/in-stock", icon: Package },
    { id: "asset-in-use", name: "Assets In Use", path: "/in-use", icon: UserCheck },
    { id: "asset-assignments", name: "Custody & Allocations", path: "/assignments", icon: UserCheck, roles: ["Admin", "IT Support", "IT Engineer", "Store Manager", "Employee"] },
    { id: "asset-maintenance", name: "Maintenance & Tickets", path: "/maintenance", icon: Wrench, roles: ["Admin", "IT Support", "IT Manager", "IT Supervisor", "IT Engineer", "Store Manager"] },
    { id: "asset-procurement", name: "Procurement & Orders", path: "/procurement", icon: ShoppingBag, roles: ["Admin", "IT Support", "Store Manager", "IT Manager", "IT Supervisor"] },
    { id: "asset-reports", name: "Hardware Reports", path: "/reports", icon: BarChart3, roles: ["Admin", "IT Support", "IT Manager", "IT Supervisor", "Approver"] }
  ]
};

  const licenseGroup = {
    id: "licenses",
    name: "Software Licenses",
    icon: KeyRound,
    items: [
      { id: "lic-dashboard", name: "License Dashboard", path: "/licenses/dashboard" },
      { id: "lic-inventory", name: "License Inventory", path: "/licenses/inventory" },
      { id: "lic-assignments", name: "Seat Assignments", path: "/licenses/assignments" },
      { id: "lic-renewals", name: "Expiry & Renewals", path: "/licenses/renewals", roles: ["Admin", "IT Support", "IT Manager", "IT Supervisor", "Store Manager"] },
      { id: "lic-reports", name: "License Reports", path: "/licenses/reports", roles: ["Admin", "IT Support", "IT Manager", "IT Supervisor", "Approver"] }
    ]
  };
  const adminGroup = {
    id: "admin",
    name: "Administration & Masters",
    icon: SlidersHorizontal,
    roles: ["Admin", "IT Support", "IT Manager", "IT Supervisor", "Store Manager"],
    items: [
      { id: "admin-locations", name: "Plant Locations", path: "/locations", icon: MapPin, roles: ["Admin", "IT Support", "IT Engineer", "Store Manager", "Approver"] },
      { id: "admin-employees", name: "Employee Directory", path: "/employees", icon: Users, roles: ["Admin", "IT Support", "IT Manager", "IT Supervisor", "IT Engineer", "Store Manager", "Approver"] },
      { id: "admin-vendors", name: "Vendors & Suppliers", path: "/vendors", icon: Building2, roles: ["Admin", "IT Support", "Store Manager", "IT Manager", "IT Supervisor"] },
      { id: "admin-categories", name: "Categories & Specs", path: "/categories", icon: FolderTree, roles: ["Admin", "IT Support"] },
      { id: "admin-activity", name: "Activity & Audit Logs", path: "/activity", icon: History, roles: ["Admin", "IT Support", "IT Manager", "IT Supervisor", "Approver"] },
      { id: "admin-settings", name: "System Settings", path: "/settings", icon: Settings }
    ]
  };
  const filterByRole = (items) => {
    return items.filter((item) => {
      if (!item.roles) return true;
      if (user?.role === "Admin") return true;
      return user ? item.roles.includes(user.role) : false;
    });
  };
  const renderDropdownGroup = (group) => {
    const visibleItems = filterByRole(group.items);
    if (visibleItems.length === 0) return null;
    if (group.roles && user?.role !== "Admin" && !group.roles.includes(user?.role)) {
      return null;
    }
    const Icon = group.icon;
    const isOpen = !!openSections[group.id];
    const isGroupActive = visibleItems.some(
      (item) => currentPath === item.path || item.path !== "/dashboard" && currentPath.startsWith(item.path)
    );
    return /* @__PURE__ */ jsxs("div", { className: "space-y-0.5", children: [
      /* @__PURE__ */ jsxs(
        "button",
        {
          onClick: () => toggleSection(group.id),
          className: `w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all group select-none ${isGroupActive ? "bg-slate-900 text-white font-semibold" : "text-slate-300 hover:text-white hover:bg-slate-900/80"}`,
          children: [
            /* @__PURE__ */ jsx(
              Icon,
              {
                className: `w-4 h-4 shrink-0 transition-colors ${isGroupActive ? "text-indigo-400" : "text-slate-400 group-hover:text-slate-200"}`
              }
            ),
            /* @__PURE__ */ jsx("span", { className: "truncate flex-1 text-left", children: group.name }),
            group.badge && /* @__PURE__ */ jsx("span", { className: "text-[10px] bg-indigo-500/20 text-indigo-300 font-semibold px-1.5 py-0.5 rounded mr-1", children: group.badge }),
            isOpen ? /* @__PURE__ */ jsx(ChevronDown, { className: "w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform" }) : /* @__PURE__ */ jsx(ChevronRight, { className: "w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform" })
          ]
        }
      ),
      isOpen && /* @__PURE__ */ jsx("div", { className: "pl-7 pr-1 py-1 space-y-0.5 border-l border-slate-800 ml-5 animate-in fade-in duration-150", children: visibleItems.map((item) => {
        const ItemIcon = item.icon;
        const isChildActive = currentPath === item.path || item.path !== "/dashboard" && currentPath.startsWith(item.path + "/") || item.path === "/licenses/dashboard" && currentPath === "/licenses";
        return /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => onNavigate(item.path),
            className: `w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-all text-left ${isChildActive ? "bg-indigo-600 text-white font-semibold shadow-xs" : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"}`,
            children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 truncate", children: [
                ItemIcon && /* @__PURE__ */ jsx(ItemIcon, { className: `w-3.5 h-3.5 shrink-0 ${isChildActive ? "text-white" : "text-slate-500"}` }),
                /* @__PURE__ */ jsx("span", { className: "truncate", children: item.name })
              ] }),
              isChildActive && /* @__PURE__ */ jsx("span", { className: "w-1.5 h-1.5 rounded-full bg-white shrink-0 ml-1" })
            ]
          },
          item.id
        );
      }) })
    ] }, group.id);
  };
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
        /* @__PURE__ */ jsx("div", { className: "px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400", children: "Overview" }),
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
            onClick: () => onNavigate("/scanner"),
            className: `w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all group ${currentPath === "/scanner" ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/30 font-semibold" : "text-slate-300 hover:text-white hover:bg-slate-900"}`,
            children: [
              /* @__PURE__ */ jsx(
                QrCode,
                {
                  className: `w-4 h-4 shrink-0 transition-colors ${currentPath === "/scanner" ? "text-white" : "text-slate-400 group-hover:text-slate-200"}`
                }
              ),
              /* @__PURE__ */ jsx("span", { className: "truncate flex-1 text-left", children: "QR / Barcode Scanner" }),
              currentPath === "/scanner" && /* @__PURE__ */ jsx("span", { className: "w-1.5 h-1.5 rounded-full bg-white shrink-0" })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
        /* @__PURE__ */ jsx("div", { className: "px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400", children: "Lifecycle Modules" }),
        renderDropdownGroup(assetGroup),
        renderDropdownGroup(licenseGroup)
      ] }),
      adminGroup.roles.includes(user?.role || "") && /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
        /* @__PURE__ */ jsx("div", { className: "px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400", children: "System Masters" }),
        renderDropdownGroup(adminGroup)
      ] })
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
