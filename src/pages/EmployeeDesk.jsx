import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Trash2, X } from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";
import { api } from "../services/api.js";

const emptyForm = {
  employee_id: "",
  full_name: "",
  email: "",
  department: "",
  designation: "",
  phone: ""
};

const EmployeeDesk = () => {
  const { user } = useAuth();
  const canManageEmployees = user?.role === "Admin";
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deletingEmployeeId, setDeletingEmployeeId] = useState("");
  const [deletingSelected, setDeletingSelected] = useState(false);
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadEmployees = async () => {
    setLoading(true);
    setError("");
    try {
      const [employeeResponse, userResponse] = await Promise.all([
        api.getEmployees(),
        api.getUsers()
      ]);
      const userEmployeeIds = new Set(
        (userResponse.users || []).map((account) => String(account.employee_id || "").toLowerCase())
      );
      setEmployees((employeeResponse.employees || []).map((employee) => ({
        ...employee,
        has_user_account: userEmployeeIds.has(String(employee.employee_id || "").toLowerCase())
      })));
      setSelectedEmployeeIds([]);
    } catch (requestError) {
      setError(requestError.message || "Unable to load employees.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, []);

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return employees;
    return employees.filter((employee) =>
      [employee.full_name, employee.employee_id, employee.email, employee.department, employee.designation]
        .some((value) => value?.toLowerCase().includes(query))
    );
  }, [employees, search]);
  const selectableEmployees = filteredEmployees.filter((employee) => !employee.has_user_account);
  const allSelectableEmployeesSelected = selectableEmployees.length > 0 &&
    selectableEmployees.every((employee) => selectedEmployeeIds.includes(employee.id));

  const departmentCount = new Set(
    employees.map((employee) => employee.department?.trim()).filter(Boolean)
  ).size;
  const assignedAssetCount = employees.reduce(
    (total, employee) => total + (employee.assigned_asset_count || 0),
    0
  );

  const handleCreateEmployee = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const response = await api.createEmployee({
        ...form,
        employee_id: form.employee_id.trim(),
        full_name: form.full_name.trim(),
        email: form.email.trim() || null,
        department: form.department.trim() || null,
        designation: form.designation.trim() || null,
        phone: form.phone.trim() || null
      });
      setEmployees((current) =>
        [...current, { ...response.employee, has_user_account: false }]
          .sort((a, b) => a.full_name.localeCompare(b.full_name))
      );
      setForm(emptyForm);
      setShowAddModal(false);
      setNotice(`${response.employee.full_name} was added to Employ Desk.`);
    } catch (requestError) {
      setError(requestError.message || "Unable to add employee.");
    } finally {
      setSaving(false);
    }
  };

  const toggleEmployeeSelection = (employeeId) => {
    setSelectedEmployeeIds((current) =>
      current.includes(employeeId)
        ? current.filter((id) => id !== employeeId)
        : [...current, employeeId]
    );
  };

  const toggleVisibleEmployeeSelection = () => {
    const visibleIds = selectableEmployees.map((employee) => employee.id);
    if (allSelectableEmployeesSelected) {
      setSelectedEmployeeIds((current) => current.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedEmployeeIds((current) => [...new Set([...current, ...visibleIds])]);
    }
  };

  const handleDeleteEmployee = async (employee) => {
    if (employee.has_user_account) {
      setError("This user-linked employee can only be removed through RoleDesk.");
      return;
    }
    if (!window.confirm(`Delete ${employee.full_name} (${employee.employee_id}) from Employ Desk? Asset history will be kept.`)) return;

    setError("");
    setNotice("");
    setDeletingEmployeeId(employee.id);
    try {
      const response = await api.deleteEmployee(employee.id);
      setEmployees((current) => current.filter((item) => item.id !== employee.id));
      setSelectedEmployeeIds((current) => current.filter((id) => id !== employee.id));
      setNotice(response.message || "Employee removed from the active directory.");
    } catch (requestError) {
      setError(requestError.message || "Unable to delete employee.");
    } finally {
      setDeletingEmployeeId("");
    }
  };

  const handleDeleteSelectedEmployees = async () => {
    const selectedEmployees = employees.filter((employee) => selectedEmployeeIds.includes(employee.id));
    if (selectedEmployees.some((employee) => employee.has_user_account)) {
      setError("User-linked employees can only be removed through RoleDesk.");
      return;
    }
    if (selectedEmployees.length === 0) return;
    if (!window.confirm(`Delete ${selectedEmployees.length} selected employee(s) from Employ Desk? Asset history will be kept.`)) return;

    const idsToDelete = selectedEmployees.map((employee) => employee.id);
    setError("");
    setNotice("");
    setDeletingSelected(true);
    try {
      const response = await api.deleteEmployees(idsToDelete);
      setEmployees((current) => current.filter((employee) => !idsToDelete.includes(employee.id)));
      setSelectedEmployeeIds([]);
      setNotice(response.message || `${response.deleted_count} employee(s) removed from the active directory.`);
    } catch (requestError) {
      setError(requestError.message || "Unable to delete selected employees.");
    } finally {
      setDeletingSelected(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Employ Desk</h1>
          <p className="mt-1 text-xs text-slate-500">
            Manage employee records. Active user accounts are automatically included in this directory.
          </p>
        </div>
        {canManageEmployees && (
          <button
            type="button"
            onClick={() => {
              setError("");
              setNotice("");
              setForm(emptyForm);
              setShowAddModal(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Employee
          </button>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <span className="text-xs font-medium text-slate-500">Employees</span>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{employees.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <span className="text-xs font-medium text-slate-500">Departments</span>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{departmentCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <span className="text-xs font-medium text-slate-500">Assigned Assets</span>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{assignedAssetCount}</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <label className="relative block w-full max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, employee ID, email, or department..."
            aria-label="Search employees"
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </label>
        <span className="shrink-0 text-xs text-slate-500">{filteredEmployees.length} employees</span>
      </div>

      {canManageEmployees && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center">
          <p className="text-xs text-slate-500">
            User-linked employees can only be removed through RoleDesk. Other employees can be deleted individually or in bulk.
          </p>
          {selectedEmployeeIds.length > 0 && (
            <div className="flex shrink-0 items-center gap-2">
              <span className="text-xs font-medium text-slate-600">{selectedEmployeeIds.length} selected</span>
              <button
                type="button"
                onClick={handleDeleteSelectedEmployees}
                disabled={deletingSelected || Boolean(deletingEmployeeId)}
                className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deletingSelected ? "Deleting..." : "Delete Selected"}
              </button>
              <button
                type="button"
                onClick={() => setSelectedEmployeeIds([])}
                disabled={deletingSelected}
                className="rounded-lg px-2 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
              >
                Clear
              </button>
            </div>
          )}
        </div>
      )}

      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className={`w-full ${canManageEmployees ? "min-w-[960px]" : "min-w-[760px]"} text-left text-sm`}>
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                {canManageEmployees && (
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all employees without user accounts"
                      checked={allSelectableEmployeesSelected}
                      disabled={selectableEmployees.length === 0 || deletingSelected}
                      onChange={toggleVisibleEmployeeSelection}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                  </th>
                )}
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Employee ID</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Designation</th>
                <th className="px-4 py-3 text-right">Assets</th>
                {canManageEmployees && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={canManageEmployees ? 8 : 6} className="px-4 py-10 text-center text-slate-500">Loading employees...</td></tr>
              ) : filteredEmployees.length === 0 ? (
                <tr><td colSpan={canManageEmployees ? 8 : 6} className="px-4 py-10 text-center text-slate-500">
                  {search ? "No employees match that search." : "No employees found."}
                </td></tr>
              ) : filteredEmployees.map((employee) => (
                <tr key={employee.id} className="hover:bg-slate-50/70">
                  {canManageEmployees && (
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${employee.full_name}`}
                        title={employee.has_user_account ? "Remove this employee through RoleDesk." : undefined}
                        checked={selectedEmployeeIds.includes(employee.id)}
                        disabled={employee.has_user_account || deletingSelected || Boolean(deletingEmployeeId)}
                        onChange={() => toggleEmployeeSelection(employee.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 disabled:opacity-40"
                      />
                    </td>
                  )}
                  <td className="px-4 py-3 font-medium text-slate-900">{employee.full_name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-indigo-700">{employee.employee_id}</td>
                  <td className="px-4 py-3 text-slate-600">{employee.email || "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{employee.department || "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{employee.designation || "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-700">{employee.assigned_asset_count || 0}</td>
                  {canManageEmployees && (
                    <td className="px-4 py-3 text-right">
                      {employee.has_user_account ? (
                        <span className="text-xs font-medium text-slate-400" title="Remove this employee through RoleDesk.">RoleDesk only</span>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Delete ${employee.full_name}`}
                          title="Delete employee"
                          onClick={() => handleDeleteEmployee(employee)}
                          disabled={deletingSelected || Boolean(deletingEmployeeId)}
                          className="inline-flex items-center justify-center rounded-lg p-2 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="add-employee-heading" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 id="add-employee-heading" className="text-lg font-bold text-slate-900">Add Employee</h2>
                <p className="mt-1 text-sm text-slate-500">This creates an employee record only, not a login user.</p>
              </div>
              <button type="button" onClick={() => setShowAddModal(false)} aria-label="Close form" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateEmployee} className="mt-5 space-y-4">
              {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Employee ID *
                  <input required maxLength={50} value={form.employee_id} onChange={(event) => setForm({ ...form, employee_id: event.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Full name *
                  <input required maxLength={150} value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Email
                  <input type="email" maxLength={200} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Department
                  <input maxLength={150} value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Designation
                  <input maxLength={150} value={form.designation} onChange={(event) => setForm({ ...form, designation: event.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Phone
                  <input maxLength={50} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
                </label>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setShowAddModal(false)} disabled={saving} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">Cancel</button>
                <button type="submit" disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">{saving ? "Saving..." : "Add Employee"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export { EmployeeDesk };
