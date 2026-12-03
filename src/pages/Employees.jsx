import { useEffect, useMemo, useState } from "react";
import { CalendarDays, KeyRound, Lock, Mail, Plus, Search, ShieldCheck, Trash2, UserRound, X } from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";
import { api } from "../services/api.js";

const roles = [
  "Admin",
  "IT Supporter",
  "IT Manager"
];

const emptyForm = {
  employee_id: "",
  full_name: "",
  role: "IT Supporter",
  password: "",
  confirm_password: "",
  category_ids: []
};

const CategoryPicker = ({ categories, selectedIds, onChange }) => {
  const [query, setQuery] = useState("");
  const selectedCategories = categories.filter((category) => selectedIds.includes(category.id));
  const filteredCategories = categories.filter((category) =>
    `${category.name} ${category.code} ${category.type}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  const toggleCategory = (categoryId) => {
    onChange(selectedIds.includes(categoryId)
      ? selectedIds.filter((id) => id !== categoryId)
      : [...selectedIds, categoryId]);
  };

  return (
    <details className="rounded-lg border border-slate-300 bg-white">
      <summary className="cursor-pointer list-none px-3 py-2 text-sm font-medium text-slate-700">
        Select categories ({selectedIds.length})
      </summary>
      <div className="border-t border-slate-200 p-3">
        <label className="relative block">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search category by name or code..."
            aria-label="Search categories"
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </label>
        <div className="mt-2 max-h-40 space-y-1 overflow-y-auto">
          {filteredCategories.length === 0 ? (
            <p className="px-2 py-3 text-center text-xs text-slate-500">No matching categories.</p>
          ) : filteredCategories.map((category) => (
            <label key={category.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-slate-50">
              <input
                type="checkbox"
                checked={selectedIds.includes(category.id)}
                onChange={() => toggleCategory(category.id)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="min-w-0 flex-1 truncate text-slate-800">{category.name}</span>
              <span className="text-xs text-slate-400">{category.code}</span>
            </label>
          ))}
        </div>
        {selectedCategories.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2">
            {selectedCategories.map((category) => (
              <span key={category.id} className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                {category.name}
              </span>
            ))}
          </div>
        )}
      </div>
    </details>
  );
};

const Employees = () => {
  const { hasRole, user: currentUser } = useAuth();
  const isAdmin = hasRole(["Admin"]);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [categoryIds, setCategoryIds] = useState([]);
  const [resetPasswordOpen, setResetPasswordOpen] = useState(false);
  const [resetPassword, setResetPassword] = useState("");
  const [confirmResetPassword, setConfirmResetPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    api.getUsers()
      .then((response) => {
        if (active) setUsers(response.users || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Unable to load users.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    api.getCategories()
      .then((response) => {
        if (active) setCategories(response.categories || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Unable to load categories.");
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return users;
    return users.filter((user) =>
      user.full_name.toLowerCase().includes(query) ||
      user.employee_id.toLowerCase().includes(query) ||
      user.role.toLowerCase().includes(query)
    );
  }, [users, search]);

  const openDetails = (user) => {
    setError("");
    setNotice("");
    setSelectedUser(user);
    setCategoryIds(user.category_ids || []);
    setResetPasswordOpen(false);
  };

  const handleCreateUser = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    if (form.password !== form.confirm_password) {
      setError("Password and confirmation do not match.");
      return;
    }

    setSaving(true);
    try {
      const response = await api.createUser(form);
      setUsers((current) => [...current, response.user].sort((a, b) => a.full_name.localeCompare(b.full_name)));
      setForm(emptyForm);
      setShowAddModal(false);
      setNotice(`User created. Share ${response.user.employee_id} and the password securely.`);
    } catch (requestError) {
      setError(requestError.message || "Unable to create user.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async (user) => {
    if (!window.confirm(`Delete user ${user.full_name} (${user.employee_id})?`)) return;
    setError("");
    setNotice("");
    setSaving(true);
    try {
      await api.deleteUser(user.id);
      setUsers((current) => current.filter((entry) => entry.id !== user.id));
      if (selectedUser?.id === user.id) setSelectedUser(null);
      setNotice(`${user.full_name} was deleted.`);
    } catch (requestError) {
      setError(requestError.message || "Unable to delete user.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCategories = async () => {
    if (!selectedUser) return;
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const response = await api.updateUserCategories(selectedUser.id, categoryIds);
      setUsers((current) => current.map((user) => user.id === response.user.id ? response.user : user));
      setSelectedUser(response.user);
      setNotice("Manager categories updated.");
    } catch (requestError) {
      setError(requestError.message || "Unable to update categories.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();
    if (!selectedUser) return;
    setError("");
    setNotice("");
    if (resetPassword !== confirmResetPassword) {
      setError("Password and confirmation do not match.");
      return;
    }

    setSaving(true);
    try {
      await api.resetUserPassword(selectedUser.id, {
        password: resetPassword,
        confirm_password: confirmResetPassword
      });
      setResetPassword("");
      setConfirmResetPassword("");
      setResetPasswordOpen(false);
      setNotice("Password reset successfully. The password is not displayed or stored in this page.");
    } catch (requestError) {
      setError(requestError.message || "Unable to reset password.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">RoleDesk</h1>
          <p className="mt-1 text-xs text-slate-500">Manage login accounts, roles, and manager category access.</p>
        </div>
        {isAdmin && (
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
            Add User
          </button>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <label className="relative block w-full max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, employee ID, or role..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </label>
        <span className="shrink-0 text-xs text-slate-500">{filteredUsers.length} users</span>
      </div>

      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</p>}
      {loading ? (
        <p className="py-12 text-center text-sm text-slate-500">Loading users...</p>
      ) : filteredUsers.length === 0 ? (
        <p className="py-12 text-center text-sm text-slate-500">{search ? "No users match that search." : "No users found."}</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredUsers.map((user) => (
            <article key={user.id} className="relative rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-md">
              <button
                type="button"
                onClick={() => openDetails(user)}
                className="block w-full rounded-lg pr-9 text-left focus:outline-none focus:ring-2 focus:ring-indigo-500"
                aria-label={`View ${user.full_name} details`}
              >
                <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-indigo-50 text-indigo-700">
                  <UserRound className="h-5 w-5" />
                </span>
                <span className="block truncate text-base font-semibold text-slate-900">{user.full_name}</span>
                <span className="mt-1 block text-sm font-medium text-indigo-700">{user.role}</span>
                <span className="mt-3 block text-xs font-medium uppercase tracking-wide text-slate-400">Employee ID</span>
                <span className="mt-0.5 block font-mono text-sm font-semibold text-slate-700">{user.employee_id}</span>
              </button>
              {isAdmin && user.id !== currentUser?.id && (
                <button
                  type="button"
                  title={`Delete ${user.full_name}`}
                  aria-label={`Delete ${user.full_name}`}
                  disabled={saving}
                  onClick={() => handleDeleteUser(user)}
                  className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </article>
          ))}
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="add-user-heading" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 id="add-user-heading" className="text-lg font-bold text-slate-900">Add User</h2>
                <p className="mt-1 text-sm text-slate-500">New users sign in with their employee ID and password.</p>
              </div>
              <button type="button" onClick={() => setShowAddModal(false)} aria-label="Close form" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Full name
                  <input required maxLength={150} value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Employee ID
                  <input required maxLength={50} autoCapitalize="characters" value={form.employee_id} onChange={(event) => setForm({ ...form, employee_id: event.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
                </label>
              </div>
              <label className="block space-y-1.5 text-sm font-medium text-slate-700">
                Role
                <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value, category_ids: event.target.value === "IT Manager" ? form.category_ids : [] })} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100">
                  {roles.map((role) => <option key={role} value={role}>{role}</option>)}
                </select>
              </label>
              {form.role === "IT Manager" && (
                <div className="space-y-1.5 text-sm font-medium text-slate-700">
                  <span>Assigned categories</span>
                  <CategoryPicker categories={categories} selectedIds={form.category_ids} onChange={(category_ids) => setForm({ ...form, category_ids })} />
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  New password
                  <input required type="password" minLength={12} autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Confirm password
                  <input required type="password" minLength={12} autoComplete="new-password" value={form.confirm_password} onChange={(event) => setForm({ ...form, confirm_password: event.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
                </label>
              </div>
              {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setShowAddModal(false)} disabled={saving} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">Cancel</button>
                <button type="submit" disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">{saving ? "Creating..." : "Create User"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="user-detail-heading" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 id="user-detail-heading" className="text-lg font-bold text-slate-900">{selectedUser.full_name}</h2>
                <p className="mt-1 text-sm font-medium text-indigo-700">{selectedUser.role} · {selectedUser.employee_id}</p>
              </div>
              <button type="button" onClick={() => setSelectedUser(null)} aria-label="Close user details" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <p className="flex items-center gap-2 text-slate-600"><ShieldCheck className="h-4 w-4 text-slate-400" />Role: {selectedUser.role}</p>
              <p className="flex items-center gap-2 text-slate-600"><UserRound className="h-4 w-4 text-slate-400" />Employee ID: {selectedUser.employee_id}</p>
              {selectedUser.email && <p className="flex items-center gap-2 text-slate-600"><Mail className="h-4 w-4 text-slate-400" />{selectedUser.email}</p>}
              <p className="flex items-center gap-2 text-slate-600"><CalendarDays className="h-4 w-4 text-slate-400" />Created: {new Date(selectedUser.created_at).toLocaleDateString()}</p>
            </div>

            {selectedUser.role === "IT Manager" && (
              <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                <div className="text-sm font-semibold text-slate-800">Assigned categories</div>
                <CategoryPicker categories={categories} selectedIds={categoryIds} onChange={setCategoryIds} />
                {isAdmin && (
                  <button type="button" onClick={handleSaveCategories} disabled={saving} className="rounded-lg border border-indigo-200 px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50">
                    {saving ? "Saving..." : "Save categories"}
                  </button>
                )}
              </div>
            )}

            {isAdmin && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                {!resetPasswordOpen ? (
                  <button type="button" onClick={() => { setError(""); setNotice(""); setResetPasswordOpen(true); }} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                    <KeyRound className="h-4 w-4" />
                    Change user password
                  </button>
                ) : (
                  <form onSubmit={handleResetPassword} className="space-y-3">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Lock className="h-4 w-4" />Set a new password</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input required type="password" minLength={12} autoComplete="new-password" aria-label="New password" placeholder="New password" value={resetPassword} onChange={(event) => setResetPassword(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
                      <input required type="password" minLength={12} autoComplete="new-password" aria-label="Confirm new password" placeholder="Confirm new password" value={confirmResetPassword} onChange={(event) => setConfirmResetPassword(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setResetPasswordOpen(false)} disabled={saving} className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100">Cancel</button>
                      <button type="submit" disabled={saving} className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">{saving ? "Saving..." : "Save password"}</button>
                    </div>
                  </form>
                )}
              </div>
            )}
            {error && <p role="alert" className="mt-4 text-sm text-rose-600">{error}</p>}
            {notice && <p role="status" className="mt-4 text-sm text-emerald-700">{notice}</p>}
          </div>
        </div>
      )}
    </div>
  );
};

export { Employees };
