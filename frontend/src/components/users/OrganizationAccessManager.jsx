
import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Search,
  Plus,
  Trash2,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import {
  getHealthSystems,
  getOrganizationHealthSystems,
  assignHealthSystem,
  removeHealthSystemAccess,
} from "../../services/userService";

export default function OrganizationAccessManager({ organizations = [] }) {
  const [catalogue, setCatalogue] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [organizationId, setOrganizationId] = useState("");
  const [search, setSearch] = useState("");
  const [loadingCatalogue, setLoadingCatalogue] = useState(true);
  const [loadingAssignments, setLoadingAssignments] = useState(false);
  const [busySystem, setBusySystem] = useState(null);
  const [busyAssignment, setBusyAssignment] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadCatalogue() {
      try {
        setLoadingCatalogue(true);
        const data = await getHealthSystems();
        setCatalogue(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message || "Could not load the health system catalogue.");
      } finally {
        setLoadingCatalogue(false);
      }
    }

    loadCatalogue();
  }, []);

  useEffect(() => {
    if (!organizationId) {
      setAssignments([]);
      return;
    }

    async function loadAssignments() {
      try {
        setLoadingAssignments(true);
        setError("");
        const data = await getOrganizationHealthSystems(organizationId);
        setAssignments(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message || "Could not load organization assignments.");
      } finally {
        setLoadingAssignments(false);
      }
    }

    loadAssignments();
  }, [organizationId]);

  const assignedSystemIds = useMemo(
    () => new Set(assignments.map((item) => Number(item.health_system))),
    [assignments]
  );

  const filteredSystems = useMemo(() => {
    const term = search.trim().toLowerCase();

    return catalogue.filter((system) => {
      const matchesSearch =
        !term ||
        system.system_name?.toLowerCase().includes(term) ||
        system.system_code?.toLowerCase().includes(term) ||
        system.country_name?.toLowerCase().includes(term);

      return matchesSearch && !assignedSystemIds.has(Number(system.system_id));
    });
  }, [catalogue, search, assignedSystemIds]);

  async function handleAssign(systemId) {
    if (!organizationId) {
      setError("Select an organization first.");
      return;
    }

    try {
      setBusySystem(systemId);
      setError("");
      setMessage("");

      await assignHealthSystem(organizationId, systemId);

      const updated = await getOrganizationHealthSystems(organizationId);
      setAssignments(Array.isArray(updated) ? updated : []);
      setMessage("Health system assigned successfully.");
    } catch (err) {
      setError(err.message || "Could not assign this health system.");
    } finally {
      setBusySystem(null);
    }
  }

  async function handleRemove(assignmentId) {
    const confirmed = window.confirm(
      "Remove this health system from the organization?"
    );

    if (!confirmed) return;

    try {
      setBusyAssignment(assignmentId);
      setError("");
      setMessage("");

      await removeHealthSystemAccess(assignmentId);

      setAssignments((current) =>
        current.filter((item) => item.id !== assignmentId)
      );

      setMessage("Health system access removed successfully.");
    } catch (err) {
      setError(err.message || "Could not remove this assignment.");
    } finally {
      setBusyAssignment(null);
    }
  }

  async function refreshAssignments() {
    if (!organizationId) return;

    try {
      setLoadingAssignments(true);
      setError("");
      const data = await getOrganizationHealthSystems(organizationId);
      setAssignments(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Could not refresh assignments.");
    } finally {
      setLoadingAssignments(false);
    }
  }

  return (
    <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-semibold text-slate-900">
              Organization Health System Access
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Assign or remove health system access for an organization.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshAssignments}
          disabled={!organizationId || loadingAssignments}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${loadingAssignments ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {message}
        </div>
      )}

      <div className="mb-6">
        <label className="mb-2 block text-sm font-medium text-slate-700">
          Select organization
        </label>

        <select
          value={organizationId}
          onChange={(event) => {
            setOrganizationId(event.target.value);
            setMessage("");
            setError("");
          }}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        >
          <option value="">Choose an organization</option>
          {organizations.map((organization) => (
            <option key={organization.id} value={organization.id}>
              {organization.name}
            </option>
          ))}
        </select>
      </div>

      {!organizationId ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
          <Building2 className="mx-auto mb-2 h-8 w-8 text-slate-400" />
          <p className="text-sm text-slate-600">
            Select an organization to manage its health system access.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-3 font-semibold text-slate-800">
              Available health systems
            </h3>

            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by system, code or country..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div className="max-h-96 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-2">
              {loadingCatalogue ? (
                <p className="p-4 text-sm text-slate-500">
                  Loading health systems...
                </p>
              ) : filteredSystems.length === 0 ? (
                <p className="p-4 text-sm text-slate-500">
                  No available health systems match your search.
                </p>
              ) : (
                filteredSystems.map((system) => (
                  <div
                    key={system.system_id}
                    className="flex items-center justify-between gap-3 rounded-lg p-3 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">
                        {system.system_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {system.country_name} · {system.system_code}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAssign(system.system_id)}
                      disabled={busySystem !== null}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {busySystem === system.system_id ? "Adding..." : "Assign"}
                    </button>
                  </div>
                ))
              )}
            </div>

            <p className="mt-2 text-xs text-slate-500">
              {filteredSystems.length} available system(s)
            </p>
          </div>

          <div>
            <h3 className="mb-3 font-semibold text-slate-800">
              Assigned health systems ({assignments.length})
            </h3>

            <div className="max-h-96 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-2">
              {loadingAssignments ? (
                <p className="p-4 text-sm text-slate-500">
                  Loading assignments...
                </p>
              ) : assignments.length === 0 ? (
                <p className="p-4 text-sm text-slate-500">
                  No health systems have been assigned to this organization.
                </p>
              ) : (
                assignments.map((assignment) => (
                  <div
                    key={assignment.id}
                    className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">
                        {assignment.health_system_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {assignment.country_name} · {assignment.system_code}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemove(assignment.id)}
                      disabled={busyAssignment !== null}
                      title="Remove access"
                      className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
