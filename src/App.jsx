import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import { AuthProvider, useAuth } from "./contexts/AuthContext.jsx";
import { Sidebar } from "./components/Sidebar.jsx";
import { Navbar } from "./components/Navbar.jsx";
import { GlobalSearchModal } from "./components/GlobalSearchModal.jsx";
import { NotificationDrawer } from "./components/NotificationDrawer.jsx";
import { AssetBot } from "./components/robot/AssetBot.jsx";
import { Login } from "./pages/Login.jsx";
import { Dashboard } from "./pages/Dashboard.jsx";
import { Inventory } from "./pages/Inventory.jsx";
import InStock from "./pages/InStock.jsx";
import InUse from "./pages/InUse.jsx";
import { AssetDetail } from "./pages/AssetDetail.jsx";
import { QRScanner } from "./pages/QRScanner.jsx";
import { Assignments } from "./pages/Assignments.jsx";
import { Requests } from "./pages/Requests.jsx";
import { Audits } from "./pages/Audits.jsx";
import { Locations } from "./pages/Locations.jsx";
import { Maintenance } from "./pages/Maintenance.jsx";
import { MaintenanceApproval } from "./pages/MaintenanceApproval.jsx";
import { Procurement } from "./pages/Procurement.jsx";
import { Reports } from "./pages/Reports.jsx";
import { Employees } from "./pages/Employees.jsx";
import { Vendors } from "./pages/Vendors.jsx";
import { Categories } from "./pages/Categories.jsx";
import { ActivityLogs } from "./pages/ActivityLogs.jsx";
import { Settings } from "./pages/Settings.jsx";
import { LicenseDashboard } from "./pages/licenses/LicenseDashboard.jsx";
import { LicenseInventory } from "./pages/licenses/LicenseInventory.jsx";
import { LicenseAssignments } from "./pages/licenses/LicenseAssignments.jsx";
import { LicenseRenewals } from "./pages/licenses/LicenseRenewals.jsx";
import { LicenseReports } from "./pages/licenses/LicenseReports.jsx";
import { LicenseCompliance } from "./pages/licenses/LicenseCompliance.jsx";
import { LicenseRequests } from "./pages/licenses/LicenseRequests.jsx";
function MainApp() {
  const { user, loading } = useAuth();
  const [currentPath, setCurrentPath] = useState(() => {
    return window.location.pathname === "/" ? "/dashboard" : window.location.pathname;
  });
  const approvalToken = new URLSearchParams(window.location.search).get("token");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notificationUnreadCount, setNotificationUnreadCount] = useState(0);
  const navigate = (path) => {
    setCurrentPath(path);
    window.history.pushState({}, "", path);
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname === "/" ? "/dashboard" : window.location.pathname);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);
  if (loading) {
    return /* @__PURE__ */ jsxs("div", { className: "min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white", children: [
      /* @__PURE__ */ jsx("div", { className: "w-10 h-10 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4" }),
      /* @__PURE__ */ jsx("h2", { className: "text-sm font-semibold tracking-wide text-slate-300", children: "Initializing AssetSphere Enterprise..." }),
      /* @__PURE__ */ jsx("span", { className: "text-xs text-slate-500 mt-1 font-mono", children: "Dixon Technologies Demo Environment" })
    ] });
  }
  if (!user) {
    if (approvalToken && currentPath.startsWith("/maintenance/approval/")) {
      const ticketId = currentPath.slice("/maintenance/approval/".length);
      return /* @__PURE__ */ jsx(MaintenanceApproval, { ticketId, approvalToken, onNavigate: navigate });
    }
    return /* @__PURE__ */ jsx(Login, {});
  }
  const renderPage = () => {
    if (currentPath.startsWith("/maintenance/approval/")) {
      const ticketId = currentPath.slice("/maintenance/approval/".length);
      return /* @__PURE__ */ jsx(MaintenanceApproval, { ticketId, approvalToken, onNavigate: navigate });
    }
    if (currentPath.startsWith("/inventory/")) {
      const assetId = currentPath.replace("/inventory/", "");
      return /* @__PURE__ */ jsx(
        AssetDetail,
        {
          assetId,
          onNavigate: navigate,
          onBack: () => navigate("/inventory")
        }
      );
    }
    switch (currentPath) {
      case "/":
      case "/dashboard":
        return /* @__PURE__ */ jsx(Dashboard, { onNavigate: navigate });
      case "/inventory":
        return /* @__PURE__ */ jsx(Inventory, { onNavigate: navigate });
      
      case "/in-stock":
        return /* @__PURE__ */ jsx(InStock, { onNavigate: navigate });  

      case "/in-use":
        return /* @__PURE__ */ jsx(InUse, { onNavigate: navigate });  
      // Software License Management Module Routes
      case "/licenses":
      case "/licenses/dashboard":
        return /* @__PURE__ */ jsx(LicenseDashboard, { onNavigate: navigate });
      case "/licenses/inventory":
        return /* @__PURE__ */ jsx(LicenseInventory, { onNavigate: navigate });
      case "/licenses/assignments":
        return /* @__PURE__ */ jsx(LicenseAssignments, { onNavigate: navigate });
      case "/licenses/renewals":
        return /* @__PURE__ */ jsx(LicenseRenewals, { onNavigate: navigate });
      case "/licenses/reports":
        return /* @__PURE__ */ jsx(LicenseReports, {});
      case "/licenses/compliance":
        return /* @__PURE__ */ jsx(LicenseCompliance, { onNavigate: navigate });
      case "/licenses/requests":
        return /* @__PURE__ */ jsx(LicenseRequests, { onNavigate: navigate });
      case "/requests":
        return /* @__PURE__ */ jsx(Requests, { onNavigate: navigate });
      case "/audits":
        return /* @__PURE__ */ jsx(Audits, { onNavigate: navigate });
      case "/scanner":
        return /* @__PURE__ */ jsx(QRScanner, { onNavigate: navigate });
      case "/assignments":
        return /* @__PURE__ */ jsx(Assignments, { onNavigate: navigate });
      case "/locations":
        return /* @__PURE__ */ jsx(Locations, { onNavigate: navigate });
      case "/maintenance":
        return /* @__PURE__ */ jsx(Maintenance, { onNavigate: navigate });
      case "/maintenance/active":
        return /* @__PURE__ */ jsx(Maintenance, { onNavigate: navigate, initialStatusFilter: "active" });
      case "/procurement":
        return /* @__PURE__ */ jsx(Procurement, { onNavigate: navigate });
      case "/reports":
        return /* @__PURE__ */ jsx(Reports, {});
      case "/employees":
        return /* @__PURE__ */ jsx(Employees, { onNavigate: navigate });
      case "/vendors":
        return /* @__PURE__ */ jsx(Vendors, {});
      case "/categories":
        return /* @__PURE__ */ jsx(Categories, {});
      case "/activity":
        return /* @__PURE__ */ jsx(ActivityLogs, {});
      case "/settings":
        return /* @__PURE__ */ jsx(Settings, {});
      default:
        return /* @__PURE__ */ jsx(Dashboard, { onNavigate: navigate });
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: "flex h-screen w-screen overflow-hidden bg-slate-50 text-slate-900", children: [
    /* @__PURE__ */ jsx(Sidebar, { currentPath, onNavigate: navigate }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1 flex flex-col min-w-0 overflow-hidden", children: [
      /* @__PURE__ */ jsx(
        Navbar,
        {
          currentPath,
          onOpenSearch: () => setIsSearchOpen(true),
          onOpenNotifications: () => setIsNotificationsOpen(true),
          onNavigate: navigate,
          unreadCount: notificationUnreadCount,
          onUnreadCountChange: setNotificationUnreadCount
        }
      ),
      /* @__PURE__ */ jsx("main", { className: "flex-1 overflow-y-auto bg-slate-50", children: renderPage() })
    ] }),
    /* @__PURE__ */ jsx(
      GlobalSearchModal,
      {
        isOpen: isSearchOpen,
        onClose: () => setIsSearchOpen(false),
        onNavigate: navigate
      }
    ),
    /* @__PURE__ */ jsx(
      NotificationDrawer,
      {
        isOpen: isNotificationsOpen,
        onClose: () => setIsNotificationsOpen(false),
        onNavigate: navigate,
        onUnreadCountChange: setNotificationUnreadCount
      }
    ),
    /* @__PURE__ */ jsx(
      AssetBot,
      {
        currentPath,
        onNavigate: navigate
      }
    )
  ] });
}
function App() {
  return /* @__PURE__ */ jsx(AuthProvider, { children: /* @__PURE__ */ jsx(MainApp, {}) });
}
export {
  App as default
};
