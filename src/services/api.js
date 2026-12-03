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
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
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
  login: (employeeId, pass) => request("/auth/login", { method: "POST", body: JSON.stringify({ employee_id: employeeId, password: pass }) }),
  getMe: () => request("/auth/me"),
  changePassword: (data) => request("/auth/change-password", { method: "POST", body: JSON.stringify(data) }),
  getUsers: () => request("/users"),
  createUser: (data) => request("/users", { method: "POST", body: JSON.stringify(data) }),
  deleteUser: (id) => request(`/users/${encodeURIComponent(id)}`, { method: "DELETE" }),
  updateUserCategories: (id, categoryIds) => request(`/users/${encodeURIComponent(id)}/categories`, {
    method: "PUT",
    body: JSON.stringify({ category_ids: categoryIds })
  }),
  resetUserPassword: (id, data) => request(`/users/${encodeURIComponent(id)}/password`, {
    method: "PUT",
    body: JSON.stringify(data)
  }),
  // Meta
  getDepartments: () => request("/meta/departments"),
  getLocations: () => request("/meta/locations"),
  createLocation: (data) => request("/meta/locations", { method: "POST", body: JSON.stringify(data) }),
  getCategories: () => request("/meta/categories"),
  createCategory: (data) => request("/meta/categories", { method: "POST", body: JSON.stringify(data) }),
  getModels: (categoryId) => request(`/meta/models${categoryId ? `?category_id=${categoryId}` : ""}`),
  getEmployees: () => request("/meta/employees"),
  createEmployee: (data) => request("/meta/employees", { method: "POST", body: JSON.stringify(data) }),
  deleteEmployee: (id) => request(`/meta/employees/${encodeURIComponent(id)}`, { method: "DELETE" }),
  deleteEmployees: (employeeIds) => request("/meta/employees/bulk-delete", {
    method: "POST",
    body: JSON.stringify({ employee_ids: employeeIds })
  }),
  getVendors: () => request("/meta/vendors"),
  createVendor: (data) => request("/meta/vendors", { method: "POST", body: JSON.stringify(data) }),
  // Assets
  getAssets: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/assets?${query}`);
  },
  getNextAssetNumber: (categoryId, dashboardLocationId) => {
    const params = { category_id: categoryId };
    if (dashboardLocationId) params.dashboard_location_id = dashboardLocationId;
    const query = new URLSearchParams(params).toString();
    return request(`/assets/next-number?${query}`);
  },
  getAsset: (id) => request(`/assets/${id}`),
  lookupAsset: (query) => request(`/assets/lookup/${encodeURIComponent(query)}`),
  createAsset: (data) => request("/assets", { method: "POST", body: JSON.stringify(data) }),
  updateAsset: (id, data) => request(`/assets/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteAsset: (id) => request(`/assets/${encodeURIComponent(id)}`, { method: "DELETE" }),
  retireAsset: (id, data) => request(`/assets/${id}/retire`, { method: "POST", body: JSON.stringify(data) }),
  getAssetQR: (id) => request(`/assets/${id}/qr`),
  getAssetDashboardLocations: (categoryId, status) => {
    const query = new URLSearchParams({ category_id: categoryId, status }).toString();
    return request(`/asset-dashboard/locations?${query}`);
  },
  getDashboardLocationAssets: (locationId) =>
    request(`/asset-dashboard/locations/${encodeURIComponent(locationId)}/assets`),
  createAssetDashboardLocation: (data) => request("/asset-dashboard/locations", {
    method: "POST",
    body: JSON.stringify(data)
  }),
  moveAssetToDashboardLocation: (assetId, locationId) => request(
    `/asset-dashboard/locations/assets/${encodeURIComponent(assetId)}/location`,
    {
      method: "PATCH",
      body: JSON.stringify({ location_id: locationId })
    }
  ),
  deleteAssetDashboardLocation: (id) => request(`/asset-dashboard/locations/${encodeURIComponent(id)}`, {
    method: "DELETE"
  }),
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
  getAvailabilitySummary: () => request("/requests/availability-summary"),
  getMatchingAssets: (requestId) => request(`/requests/${requestId}/matching-assets`),
  createRequest: (data) => request("/requests", { method: "POST", body: JSON.stringify(data) }),
  reviewRequest: (id, data) => request(`/requests/${id}/review`, { method: "PUT", body: JSON.stringify(data) }),
  allocateRequest: (id, data) => request(`/requests/${id}/allocate`, { method: "POST", body: JSON.stringify(data) }),
  // Assignments & Returns
  getAssignments: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/assignments?${query}`);
  },
  lookupEmployee: (employeeId) =>
    request(`/assignments/employee-lookup?employee_id=${encodeURIComponent(employeeId)}`),
  createAssignment: (data) => request("/assignments", { method: "POST", body: JSON.stringify(data) }),
  reassignAsset: (assetId, data) =>
    request(`/assignments/assets/${encodeURIComponent(assetId)}/reassign`, {
      method: "POST",
      body: JSON.stringify(data)
    }),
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
  getDashboardStats: () => request("/dashboard/stats"),
  getDashboardCharts: () => request("/dashboard/charts"),
  getDashboardWidgets: () => request("/dashboard/widgets"),
  // Reports
  getReportCatalog: () => request("/reports/catalog"),
  getReportData: (reportId) => {
    const query = new URLSearchParams({ report_id: reportId }).toString();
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
  getLicenseDashboard: () => request("/licenses/dashboard"),
  getSoftwareCategories: () => request("/licenses/categories"),
  createSoftwareCategory: (data) => request("/licenses/categories", { method: "POST", body: JSON.stringify(data) }),
  getLicenses: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/licenses?${query}`);
  },
  getLicense: (id) => request(`/licenses/${id}`),
  revealLicenseKey: (id) => request(`/licenses/${id}/key`),
  createLicense: (data) => request("/licenses", { method: "POST", body: JSON.stringify(data) }),
  importLicenseSpreadsheet: (formData) => request("/licenses/import/spreadsheet", { method: "POST", body: formData }),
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
  reviewLicenseRenewalApproval: (id, data) => request(`/licenses/renewals/approvals/${id}/review`, { method: "PUT", body: JSON.stringify(data) }),
  getLicenseCompliance: () => request("/licenses/compliance/audit"),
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
  getLicenseReportData: (reportId) => {
    const query = new URLSearchParams({ report_id: reportId }).toString();
    return request(`/licenses/reports/data?${query}`);
  }
};
export {
  api,
  clearAuthToken,
  getAuthToken,
  setAuthToken
};
