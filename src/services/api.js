const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";
function getAuthToken() {
  return localStorage.getItem("assetsphere_token");
}
function setAuthToken(token) {
  localStorage.setItem("assetsphere_token", token);
}
function clearAuthToken() {
  localStorage.removeItem("assetsphere_token");
}
async function request(endpoint, options = {}) {
  const token = getAuthToken();
  const headers = {
    "Content-Type": "application/json",
    ...options.headers || {}
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });
  if (response.status === 401) {
    if (!window.location.pathname.includes("/login")) {
      clearAuthToken();
      window.dispatchEvent(new CustomEvent("auth:expired"));
    }
  }
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}: Request failed`);
    }
    return data;
  }
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `HTTP ${response.status}`);
  }
  return response;
}
const api = {
  // Auth
  getDemoUsers: () => request("/auth/demo-users"),
  login: (email, pass) => request("/auth/login", { method: "POST", body: JSON.stringify({ email, password: pass }) }),
  getMe: () => request("/auth/me"),
  // Meta
  getPlants: () => request("/meta/plants"),
  getDepartments: () => request("/meta/departments"),
  getLocations: (plantId) => request(`/meta/locations${plantId ? `?plant_id=${plantId}` : ""}`),
  createLocation: (data) => request("/meta/locations", { method: "POST", body: JSON.stringify(data) }),
  getCategories: () => request("/meta/categories"),
  createCategory: (data) => request("/meta/categories", { method: "POST", body: JSON.stringify(data) }),
  getModels: (categoryId) => request(`/meta/models${categoryId ? `?category_id=${categoryId}` : ""}`),
  getEmployees: (plantId) => request(`/meta/employees${plantId ? `?plant_id=${plantId}` : ""}`),
  createEmployee: (data) => request("/meta/employees", { method: "POST", body: JSON.stringify(data) }),
  getVendors: () => request("/meta/vendors"),
  createVendor: (data) => request("/meta/vendors", { method: "POST", body: JSON.stringify(data) }),
  // Assets
  getAssets: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/assets?${query}`);
  },
  getAsset: (id) => request(`/assets/${id}`),
  lookupAsset: (query) => request(`/assets/lookup/${encodeURIComponent(query)}`),
  createAsset: (data) => request("/assets", { method: "POST", body: JSON.stringify(data) }),
  updateAsset: (id, data) => request(`/assets/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  retireAsset: (id, data) => request(`/assets/${id}/retire`, { method: "POST", body: JSON.stringify(data) }),
  getAssetQR: (id) => request(`/assets/${id}/qr`),
  getTechnicalSpecificationFields: (categoryId) => request(`/technical-specifications?category_id=${encodeURIComponent(categoryId)}`),
  createTechnicalSpecificationField: (data) => request("/technical-specifications", { method: "POST", body: JSON.stringify(data) }),
  updateTechnicalSpecificationField: (id, data) => request(`/technical-specifications/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  setTechnicalSpecificationFieldEnabled: (id, categoryId, isEnabled) => request(`/technical-specifications/${id}/enabled`, {
    method: "PATCH",
    body: JSON.stringify({ category_id: categoryId, is_enabled: isEnabled })
  }),
  deleteTechnicalSpecificationField: (id, categoryId) => request(`/technical-specifications/${id}?category_id=${encodeURIComponent(categoryId)}`, { method: "DELETE" }),
  // Requests & Availability
  getRequests: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/requests?${query}`);
  },
  getRequest: (id) => request(`/requests/${id}`),
  getAvailabilitySummary: (plantId, categoryId) => {
    const query = new URLSearchParams({
      ...plantId ? { plant_id: plantId } : {},
      ...categoryId ? { category_id: categoryId } : {}
    }).toString();
    return request(`/requests/availability-summary?${query}`);
  },
  getMatchingAssets: (requestId) => request(`/requests/${requestId}/matching-assets`),
  createRequest: (data) => request("/requests", { method: "POST", body: JSON.stringify(data) }),
  reviewRequest: (id, data) => request(`/requests/${id}/review`, { method: "PUT", body: JSON.stringify(data) }),
  allocateRequest: (id, data) => request(`/requests/${id}/allocate`, { method: "POST", body: JSON.stringify(data) }),
  // Assignments & Returns
  getAssignments: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/assignments?${query}`);
  },
  createAssignment: (data) => request("/assignments", { method: "POST", body: JSON.stringify(data) }),
  returnAssignment: (id, data) => request(`/assignments/${id}/return`, { method: "POST", body: JSON.stringify(data) }),
  // Maintenance
  getMaintenanceTickets: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/maintenance?${query}`);
  },
  createMaintenanceTicket: (data) => request("/maintenance", { method: "POST", body: JSON.stringify(data) }),
  updateMaintenanceTicket: (id, data) => request(`/maintenance/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  getMaintenanceApprovalSettings: () => request("/maintenance/approval-settings"),
  updateMaintenanceApprovalSettings: (approverEmail) => request("/maintenance/approval-settings", {
    method: "PUT",
    body: JSON.stringify({ approver_email: approverEmail })
  }),
  getMaintenanceTicketApproval: (id) => request(`/maintenance/${id}/approval`),
  reviewMaintenanceTicketApproval: (id, data) => request(`/maintenance/${id}/approval`, {
    method: "POST",
    body: JSON.stringify(data)
  }),
  getMaintenanceTicketApprovalByLink: (id, token) => request(`/maintenance/${id}/approval-link?token=${encodeURIComponent(token)}`),
  reviewMaintenanceTicketApprovalByLink: (id, data) => request(`/maintenance/${id}/approval-link`, {
    method: "POST",
    body: JSON.stringify(data)
  }),
  // Procurement
  getPurchaseOrders: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/procurement/orders?${query}`);
  },
  getPurchaseOrder: (id) => request(`/procurement/orders/${id}`),
  createPurchaseOrder: (data) => request("/procurement/orders", { method: "POST", body: JSON.stringify(data) }),
  receivePurchaseOrder: (id, data) => request(`/procurement/orders/${id}/receive`, { method: "POST", body: JSON.stringify(data) }),
  // Audits
  getAuditSessions: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/audits?${query}`);
  },
  getAuditSession: (id) => request(`/audits/${id}`),
  createAuditSession: (data) => request("/audits", { method: "POST", body: JSON.stringify(data) }),
  scanAuditItem: (sessionId, data) => request(`/audits/${sessionId}/scan`, { method: "POST", body: JSON.stringify(data) }),
  completeAuditSession: (sessionId) => request(`/audits/${sessionId}/complete`, { method: "POST" }),
  // Dashboard & Widgets
  getDashboardStats: (plantId) => request(`/dashboard/stats${plantId ? `?plant_id=${plantId}` : ""}`),
  getDashboardCharts: (plantId) => request(`/dashboard/charts${plantId ? `?plant_id=${plantId}` : ""}`),
  getDashboardWidgets: (plantId) => request(`/dashboard/widgets${plantId ? `?plant_id=${plantId}` : ""}`),
  // Reports
  getReportCatalog: () => request("/reports/catalog"),
  getReportData: (reportId, plantId) => {
    const query = new URLSearchParams({
      report_id: reportId,
      ...plantId ? { plant_id: plantId } : {}
    }).toString();
    return request(`/reports/query?${query}`);
  },
  // Notifications
  getNotifications: () => request("/notifications"),
  markNotificationRead: (id) => request(`/notifications/${id}/read`, { method: "PUT" }),
  markAllNotificationsRead: () => request("/notifications/read-all", { method: "PUT" }),
  // Activity Logs & Global Search
  getActivityLogs: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/activity/logs?${query}`);
  },
  globalSearch: (query) => request(`/search/global?q=${encodeURIComponent(query)}`),
  // Software License Management Module
  getLicenseDashboard: (plantId) => request(`/licenses/dashboard${plantId && plantId !== "all" ? `?plant_id=${plantId}` : ""}`),
  getSoftwareCategories: () => request("/licenses/categories"),
  createSoftwareCategory: (data) => request("/licenses/categories", { method: "POST", body: JSON.stringify(data) }),
  getLicenses: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/licenses?${query}`);
  },
  getLicense: (id) => request(`/licenses/${id}`),
  revealLicenseKey: (id) => request(`/licenses/${id}/key`),
  createLicense: (data) => request("/licenses", { method: "POST", body: JSON.stringify(data) }),
  updateLicense: (id, data) => request(`/licenses/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteLicense: (id) => request(`/licenses/${id}`, { method: "DELETE" }),
  getLicenseAssignments: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/licenses/assignments/all?${query}`);
  },
  createLicenseAssignment: (data) => request("/licenses/assignments", { method: "POST", body: JSON.stringify(data) }),
  releaseLicenseAssignment: (id, data = {}) => request(`/licenses/assignments/${id}/release`, { method: "POST", body: JSON.stringify(data) }),
  reassignLicenseAssignment: (id, data) => request(`/licenses/assignments/${id}/reassign`, { method: "POST", body: JSON.stringify(data) }),
  getLicenseRenewals: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/licenses/renewals/list?${query}`);
  },
  renewLicense: (id, data) => request(`/licenses/${id}/renew`, { method: "POST", body: JSON.stringify(data) }),
  markRenewalPending: (id) => request(`/licenses/${id}/mark-renewal-pending`, { method: "POST" }),
  getLicenseCompliance: (plantId) => request(`/licenses/compliance/audit${plantId && plantId !== "all" ? `?plant_id=${plantId}` : ""}`),
  getLicenseRequests: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/licenses/requests/list?${query}`);
  },
  createLicenseRequest: (data) => request("/licenses/requests", { method: "POST", body: JSON.stringify(data) }),
  reviewLicenseRequest: (id, data) => request(`/licenses/requests/${id}/review`, { method: "PUT", body: JSON.stringify(data) }),
  allocateLicenseRequest: (id, data) => request(`/licenses/requests/${id}/allocate`, { method: "POST", body: JSON.stringify(data) }),
  getLicensesByAsset: (assetId) => request(`/licenses/by-asset/${assetId}`),
  getLicensesByEmployee: (employeeId) => request(`/licenses/by-employee/${employeeId}`),
  getLicenseReportCatalog: () => request("/licenses/reports/catalog"),
  getLicenseReportData: (reportId, plantId) => {
    const query = new URLSearchParams({
      report_id: reportId,
      ...plantId && plantId !== "all" ? { plant_id: plantId } : {}
    }).toString();
    return request(`/licenses/reports/data?${query}`);
  }
};
export {
  api,
  clearAuthToken,
  getAuthToken,
  setAuthToken
};
