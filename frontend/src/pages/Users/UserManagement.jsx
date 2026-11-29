import { useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  Building2,
  ShieldCheck,
  RefreshCw,
  Search,
  UserCheck,
  UserX,
  X,
  Edit2,
} from "lucide-react";

import PageHeader from "../../components/common/PageHeader";
import { useAuth } from "../../context/AuthContext";
import OrganizationAccessManager from "../../components/users/OrganizationAccessManager";

import {
  getUsers,
  getOrganizations,
  createUser,
  updateUser,
  updateUserStatus,
  createOrganization,
} from "../../services/userService";

// Available user roles
const roles = [
  { value: "hospital_admin", label: "Hospital Administrator" },
  { value: "hospital_manager", label: "Hospital Manager" },
  { value: "data_analyst", label: "Data Analyst" },
  { value: "government_viewer", label: "Government Viewer" },
  { value: "super_admin", label: "Super Admin" },
];

// Initial user form
const initialUserForm = {
  username: "",
  email: "",
  password: "",
  first_name: "",
  last_name: "",
  role: "hospital_manager",
  organization: "",
  phone: "",
};

// Initial organization form
const initialOrganizationForm = {
  name: "",
  organization_type: "hospital",
  country: "",
  address: "",
};

function roleLabel(role) {
  return roles.find((item) => item.value === role)?.label || role || "Unknown";
}

export default function UserManagement() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [organizations, setOrganizations] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");

  const [showUserForm, setShowUserForm] = useState(false);
  const [showOrganizationForm, setShowOrganizationForm] = useState(false);

  const [editingUser, setEditingUser] = useState(null);

  const [userForm, setUserForm] = useState(initialUserForm);

  const [organizationForm, setOrganizationForm] = useState(
    initialOrganizationForm,
  );

  // ==========================================
  // LOAD USERS AND ORGANIZATIONS
  // ==========================================

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [userData, organizationData] = await Promise.all([
        getUsers(),
        getOrganizations(),
      ]);

      setUsers(Array.isArray(userData) ? userData : userData.results || []);

      setOrganizations(
        Array.isArray(organizationData)
          ? organizationData
          : organizationData.results || [],
      );
    } catch (err) {
      setError(err.message || "Unable to load user information.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // ==========================================
  // FORM INPUT HANDLERS
  // ==========================================

  function updateUserField(event) {
    const { name, value } = event.target;

    setUserForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function updateOrganizationField(event) {
    const { name, value } = event.target;

    setOrganizationForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function closeUserForm() {
    setShowUserForm(false);
    setEditingUser(null);
    setUserForm(initialUserForm);
  }

  // ==========================================
  // CREATE USER
  // ==========================================

  async function handleCreateUser(event) {
    event.preventDefault();

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        ...userForm,
        organization: userForm.organization
          ? Number(userForm.organization)
          : null,
      };

      await createUser(payload);

      setSuccess("User account created successfully.");

      setUserForm(initialUserForm);
      setShowUserForm(false);
      setEditingUser(null);

      await loadData();
    } catch (err) {
      setError(err.message || "Unable to create the user account.");
    } finally {
      setSubmitting(false);
    }
  }

  // ==========================================
  // OPEN EDIT USER FORM
  // ==========================================

  function handleEditUser(user) {
    // Prevent editing the currently logged-in account
    if (user.id === currentUser?.id) {
      setError("You cannot edit your own Super Admin account here.");
      return;
    }

    setError("");
    setSuccess("");

    setEditingUser(user);

    // Fill the form with the selected user's information
    setUserForm({
      username: user.username || "",
      email: user.email || "",
      password: "",
      first_name: user.first_name || "",
      last_name: user.last_name || "",
      role: user.role || "hospital_manager",
      organization: user.organization ? String(user.organization) : "",
      phone: user.phone || "",
    });

    setShowUserForm(true);
    setShowOrganizationForm(false);
  }

  // ==========================================
  // UPDATE EXISTING USER
  // ==========================================

  async function handleUpdateUser(event) {
    event.preventDefault();

    if (!editingUser) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        first_name: userForm.first_name,
        last_name: userForm.last_name,
        email: userForm.email,
        phone: userForm.phone,
        role: userForm.role,
        organization: userForm.organization
          ? Number(userForm.organization)
          : null,
      };

      // Only send password when a new password was entered
      if (userForm.password.trim()) {
        payload.password = userForm.password;
      }

      await updateUser(editingUser.id, payload);

      setSuccess(`${editingUser.username} has been updated successfully.`);

      closeUserForm();

      await loadData();
    } catch (err) {
      setError(err.message || "Unable to update the user account.");
    } finally {
      setSubmitting(false);
    }
  }

  // ==========================================
  // CREATE ORGANIZATION
  // ==========================================

  async function handleCreateOrganization(event) {
    event.preventDefault();

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      await createOrganization(organizationForm);

      setSuccess("Organization created successfully.");

      setOrganizationForm(initialOrganizationForm);
      setShowOrganizationForm(false);

      await loadData();
    } catch (err) {
      setError(err.message || "Unable to create the organization.");
    } finally {
      setSubmitting(false);
    }
  }

  // ==========================================
  // ACTIVATE / DEACTIVATE USER
  // ==========================================

  async function handleStatusChange(user) {
    const action = user.is_active ? "deactivate" : "activate";

    if (
      !window.confirm(`Are you sure you want to ${action} ${user.username}?`)
    ) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      await updateUserStatus(user.id, !user.is_active);

      setSuccess(`${user.username} has been ${action}d successfully.`);

      await loadData();
    } catch (err) {
      setError(err.message || "Unable to update account status.");
    }
  }

  // ==========================================
  // SEARCH AND FILTER USERS
  // ==========================================

  const filteredUsers = users.filter((user) => {
    const searchText = search.toLowerCase();

    return (
      user.username?.toLowerCase().includes(searchText) ||
      user.email?.toLowerCase().includes(searchText) ||
      user.first_name?.toLowerCase().includes(searchText) ||
      user.last_name?.toLowerCase().includes(searchText) ||
      user.role?.toLowerCase().includes(searchText) ||
      user.organization_name?.toLowerCase().includes(searchText)
    );
  });

  const activeUsers = users.filter((user) => user.is_active).length;

  const inactiveUsers = users.length - activeUsers;

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        subtitle="Create accounts, assign roles and manage platform access."
      />

      {/* SUMMARY CARDS */}

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          title="Total Users"
          value={users.length}
          icon={Users}
          color="blue"
        />

        <SummaryCard
          title="Active Users"
          value={activeUsers}
          icon={UserCheck}
          color="emerald"
        />

        <SummaryCard
          title="Organizations"
          value={organizations.length}
          icon={Building2}
          color="violet"
        />
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* SUCCESS MESSAGE */}

      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {/* SEARCH AND ACTION BUTTONS */}

      <div className="flex flex-col justify-between gap-3 sm:flex-row">
        <div className="relative w-full sm:max-w-sm">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search users..."
            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setShowOrganizationForm(!showOrganizationForm);
              setShowUserForm(false);
              setEditingUser(null);
            }}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Building2 size={17} />
            Add organization
          </button>

          <button
            onClick={() => {
              closeUserForm();
              setShowUserForm(true);
              setShowOrganizationForm(false);
            }}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <UserPlus size={17} />
            Create user
          </button>

          <button
            onClick={loadData}
            disabled={loading}
            className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            title="Refresh"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* CREATE / EDIT USER FORM */}

      {showUserForm && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900">
                {editingUser ? "Edit user account" : "Create user account"}
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                {editingUser
                  ? "Update the user's information, role and organization."
                  : "Provide the login details and access role."}
              </p>
            </div>

            <button
              onClick={closeUserForm}
              className="text-slate-400 hover:text-slate-700"
              aria-label="Close form"
            >
              <X size={20} />
            </button>
          </div>

          <form
            onSubmit={editingUser ? handleUpdateUser : handleCreateUser}
            className="grid gap-4 md:grid-cols-2"
          >
            {/* USERNAME */}

            <FormField label="Username">
              <input
                name="username"
                value={userForm.username}
                onChange={updateUserField}
                required
                disabled={Boolean(editingUser)}
                className={`${fieldClass} disabled:cursor-not-allowed disabled:bg-slate-100`}
                placeholder="e.g. hospitalmanager01"
              />
            </FormField>

            {/* EMAIL */}

            <FormField label="Email address">
              <input
                type="email"
                name="email"
                value={userForm.email}
                onChange={updateUserField}
                className={fieldClass}
                placeholder="user@example.com"
              />
            </FormField>

            {/* FIRST NAME */}

            <FormField label="First name">
              <input
                name="first_name"
                value={userForm.first_name}
                onChange={updateUserField}
                className={fieldClass}
                placeholder="First name"
              />
            </FormField>

            {/* LAST NAME */}

            <FormField label="Last name">
              <input
                name="last_name"
                value={userForm.last_name}
                onChange={updateUserField}
                className={fieldClass}
                placeholder="Last name"
              />
            </FormField>

            {/* CREATE PASSWORD */}

            {!editingUser && (
              <FormField label="Temporary password">
                <input
                  type="password"
                  name="password"
                  value={userForm.password}
                  onChange={updateUserField}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className={fieldClass}
                  placeholder="At least 8 characters"
                />
              </FormField>
            )}

            {/* OPTIONAL PASSWORD UPDATE */}

            {editingUser && (
              <FormField label="New password (optional)">
                <input
                  type="password"
                  name="password"
                  value={userForm.password}
                  onChange={updateUserField}
                  minLength={8}
                  autoComplete="new-password"
                  className={fieldClass}
                  placeholder="Leave blank to keep current password"
                />
              </FormField>
            )}

            {/* PHONE */}

            <FormField label="Phone number">
              <input
                name="phone"
                value={userForm.phone}
                onChange={updateUserField}
                className={fieldClass}
                placeholder="Optional"
              />
            </FormField>

            {/* ROLE */}

            <FormField label="User role">
              <select
                name="role"
                value={userForm.role}
                onChange={updateUserField}
                className={fieldClass}
              >
                {roles.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </FormField>

            {/* ORGANIZATION */}

            <FormField label="Organization">
              <select
                name="organization"
                value={userForm.organization}
                onChange={updateUserField}
                className={fieldClass}
              >
                <option value="">No organization assigned</option>

                {organizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.name}
                  </option>
                ))}
              </select>
            </FormField>

            {/* FORM BUTTONS */}

            <div className="flex flex-wrap gap-3 pt-2 md:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting
                  ? editingUser
                    ? "Updating..."
                    : "Creating..."
                  : editingUser
                    ? "Save changes"
                    : "Create account"}
              </button>

              <button
                type="button"
                onClick={closeUserForm}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADD ORGANIZATION FORM */}

      {showOrganizationForm && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900">Add organization</h3>

              <p className="mt-1 text-sm text-slate-500">
                Register a hospital or government agency.
              </p>
            </div>

            <button
              onClick={() => setShowOrganizationForm(false)}
              aria-label="Close form"
              className="text-slate-400 hover:text-slate-700"
            >
              <X size={20} />
            </button>
          </div>

          <form
            onSubmit={handleCreateOrganization}
            className="grid gap-4 md:grid-cols-2"
          >
            <FormField label="Organization name">
              <input
                name="name"
                value={organizationForm.name}
                onChange={updateOrganizationField}
                required
                className={fieldClass}
                placeholder="Hospital or agency name"
              />
            </FormField>

            <FormField label="Organization type">
              <select
                name="organization_type"
                value={organizationForm.organization_type}
                onChange={updateOrganizationField}
                className={fieldClass}
              >
                <option value="hospital">Hospital</option>
                <option value="government">Government Agency</option>
                <option value="other">Other</option>
              </select>
            </FormField>

            <FormField label="Country">
              <input
                name="country"
                value={organizationForm.country}
                onChange={updateOrganizationField}
                className={fieldClass}
                placeholder="Country"
              />
            </FormField>

            <FormField label="Address">
              <input
                name="address"
                value={organizationForm.address}
                onChange={updateOrganizationField}
                className={fieldClass}
                placeholder="Organization address"
              />
            </FormField>

            <div className="flex gap-3 pt-2 md:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting ? "Saving..." : "Save organization"}
              </button>

              <button
                type="button"
                onClick={() => setShowOrganizationForm(false)}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* USERS TABLE */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-5">
          <h3 className="font-bold text-slate-900">Platform accounts</h3>

          <p className="mt-1 text-sm text-slate-500">
            Review user roles, organizations and account status.
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading user accounts...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No users found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-semibold">User</th>

                  <th className="px-6 py-4 font-semibold">Role</th>

                  <th className="px-6 py-4 font-semibold">Organization</th>

                  <th className="px-6 py-4 font-semibold">Status</th>

                  <th className="px-6 py-4 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50">
                    {/* USER INFORMATION */}

                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900">
                        {user.first_name || user.last_name
                          ? `${user.first_name || ""} ${user.last_name || ""}`.trim()
                          : user.username}
                      </div>

                      <div className="mt-1 text-xs text-slate-500">
                        @{user.username}
                      </div>

                      <div className="mt-1 text-xs text-slate-500">
                        {user.email || "No email provided"}
                      </div>
                    </td>

                    {/* USER ROLE */}

                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700">
                        <ShieldCheck size={14} />
                        {roleLabel(user.role)}
                      </span>
                    </td>

                    {/* ORGANIZATION */}

                    <td className="px-6 py-4 text-slate-600">
                      {user.organization_name || "Not assigned"}
                    </td>

                    {/* ACCOUNT STATUS */}

                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                          user.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {user.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    {/* ACTION BUTTONS */}

                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => handleEditUser(user)}
                        disabled={user.id === currentUser?.id}
                        className="mr-2 inline-flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-40"
                        title={
                          user.id === currentUser?.id
                            ? "You cannot edit your own account"
                            : "Edit user"
                        }
                      >
                        <Edit2 size={15} />
                        Edit
                      </button>

                      <button
                        onClick={() => handleStatusChange(user)}
                        disabled={user.is_superuser}
                        className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${
                          user.is_active
                            ? "bg-red-50 text-red-700 hover:bg-red-100"
                            : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        }`}
                      >
                        {user.is_active ? (
                          <UserX size={15} />
                        ) : (
                          <UserCheck size={15} />
                        )}

                        {user.is_active ? "Deactivate" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* INACTIVE USERS INFORMATION */}

      <OrganizationAccessManager organizations={organizations} />

      <p className="text-xs text-slate-500">
        {inactiveUsers} inactive account(s). Inactive users cannot log in.
      </p>
    </div>
  );
}

// ==========================================
// SHARED FORM STYLES
// ==========================================

const fieldClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500";

function FormField({ label, children }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </span>

      {children}
    </label>
  );
}

// ==========================================
// SUMMARY CARD
// ==========================================

function SummaryCard({ title, value, icon: Icon, color }) {
  const colorClasses = {
    blue: "bg-blue-50 text-blue-700",
    emerald: "bg-emerald-50 text-emerald-700",
    violet: "bg-violet-50 text-violet-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{title}</p>

        <div className={`rounded-xl p-2.5 ${colorClasses[color]}`}>
          <Icon size={20} />
        </div>
      </div>

      <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
