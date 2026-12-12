import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getAllUsers, getTeamMembers } from "../../services/user.service";
import { useAuth } from "../../hooks/useAuth";
import {
  getLeads,
  createLead,
  getLeadById,
  updateLead,
  deleteLead,
} from "../../services/lead.service";

const initialFormData = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  company: "",
  source: "other",
  notes: "",
  assignedTo: "",
};

function LeadsPage() {
  const { id } = useParams();

  return id ? <LeadDetailsPage id={id} /> : <LeadsListPage />;
}

function LeadsListPage() {
  const navigate = useNavigate();

  const { user } = useAuth();

  const [leads, setLeads] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(initialFormData);
  const [employees, setEmployees] = useState([]);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");

  // Fetch leads with search and filters
  const fetchLeads = useCallback(async (params = {}) => {
    try {
      const result = await getLeads({ limit: 10, ...params });

      setLeads(result.leads || []);
      setPagination(result.pagination || null);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to fetch leads.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial loading
  useEffect(() => {
    let ignore = false;

    const loadLeads = async () => {
      try {
        const result = await getLeads({ page: 1, limit: 10 });

        if (!ignore) {
          setLeads(result.leads || []);
          setPagination(result.pagination || null);
          setError("");
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || "Unable to fetch leads.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    void loadLeads();

    return () => {
      ignore = true;
    };
  }, []);

  // Build query parameters
  const getFilterParams = () => {
    const params = {};

    if (searchTerm.trim()) {
      params.search = searchTerm.trim();
    }

    if (statusFilter) {
      params.status = statusFilter;
    }

    if (sourceFilter) {
      params.source = sourceFilter;
    }

    return params;
  };

  // Open Add Lead form
  const openForm = async () => {
    setFormError("");
    setFormData(initialFormData);
    setShowForm(true);

    if (user?.role === "admin" || user?.role === "manager") {
      try {
        const result =
          user.role === "admin" ? await getAllUsers() : await getTeamMembers();

        setEmployees(
          result.filter(
            (employee) => employee.role === "employee" && employee.isActive,
          ),
        );
      } catch (err) {
        setFormError(
          err.response?.data?.message || "Unable to load employees.",
        );
      }
    }
  };

  // Handle form inputs
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Create lead
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormLoading(true);

    try {
      const payload = { ...formData };

      if (!payload.assignedTo) {
        delete payload.assignedTo;
      }

      await createLead(payload);

      setShowForm(false);
      setFormData(initialFormData);
      setSearchTerm("");
      setStatusFilter("");
      setSourceFilter("");
      setCurrentPage(1);
      setLoading(true);

      await fetchLeads({ page: 1 });
    } catch (err) {
      setFormError(err.response?.data?.message || "Unable to create lead.");
    } finally {
      setFormLoading(false);
    }
  };

  // Apply search and filters
  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    setLoading(true);
    setError("");

    fetchLeads({ ...getFilterParams(), page: 1 });
  };

  // Clear all filters
  const handleClearFilters = () => {
    setSearchTerm("");
    setStatusFilter("");
    setSourceFilter("");
    setCurrentPage(1);
    setLoading(true);
    setError("");

    fetchLeads({ page: 1 });
  };

  // Refresh current results
  const handleRefresh = () => {
    setLoading(true);
    setError("");

    fetchLeads({ ...getFilterParams(), page: currentPage });
  };

  // Change pages while retaining the current filters
  const handlePageChange = (page) => {
    setCurrentPage(page);
    setLoading(true);
    setError("");

    fetchLeads({ ...getFilterParams(), page });
  };

  if (loading) return <p>Loading leads...</p>;

  if (error) {
    return <p className="text-red-400">{error}</p>;
  }

  return (
    <div>
      {/* Page heading */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Leads</h1>
          <p className="mt-2 text-gray-400">
            Manage and track your business leads.
          </p>
        </div>

        <button
          onClick={openForm}
          className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          + Add Lead
        </button>
      </div>

      {/* Add Lead Form */}
      {showForm && (
        <div className="mb-8 rounded-xl border border-gray-700 bg-gray-800 p-6">
          <h2 className="mb-5 text-xl font-semibold">Create New Lead</h2>

          {formError && (
            <p className="mb-4 text-sm text-red-400">{formError}</p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  First Name *
                </label>
                <input
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  minLength={2}
                  maxLength={50}
                  required
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Last Name *
                </label>
                <input
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  minLength={2}
                  maxLength={50}
                  required
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Phone
                </label>
                <input
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Company
                </label>
                <input
                  name="company"
                  value={formData.company}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Source
                </label>
                <select
                  name="source"
                  value={formData.source}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                >
                  <option value="website">Website</option>
                  <option value="referral">Referral</option>
                  <option value="social_media">Social Media</option>
                  <option value="advertisement">Advertisement</option>
                  <option value="cold_call">Cold Call</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            {(user?.role === "admin" || user?.role === "manager") && (
              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Assign Employee {user.role === "manager" ? "*" : ""}
                </label>

                <select
                  name="assignedTo"
                  value={formData.assignedTo}
                  onChange={handleChange}
                  required={user.role === "manager"}
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                >
                  <option value="">Select an employee</option>

                  {employees.map((employee) => (
                    <option key={employee._id} value={employee._id}>
                      {employee.name} ({employee.email})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm text-gray-300">Notes</label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                maxLength={1000}
                rows={3}
                className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={formLoading}
                className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {formLoading ? "Creating..." : "Create Lead"}
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-gray-600 px-5 py-2 text-gray-300 hover:bg-gray-700"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search and Filters */}
      <form onSubmit={handleSearch} className="mb-5 flex flex-wrap gap-3">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by name, email or company..."
          className="w-full max-w-md rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white outline-none focus:border-blue-500"
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white"
        >
          <option value="">All Statuses</option>
          <option value="new">New</option>
          <option value="contacted">Contacted</option>
          <option value="qualified">Qualified</option>
          <option value="converted">Converted</option>
          <option value="lost">Lost</option>
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white"
        >
          <option value="">All Sources</option>
          <option value="website">Website</option>
          <option value="referral">Referral</option>
          <option value="social_media">Social Media</option>
          <option value="advertisement">Advertisement</option>
          <option value="cold_call">Cold Call</option>
          <option value="other">Other</option>
        </select>

        <button
          type="submit"
          className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
        >
          Apply Filters
        </button>

        <button
          type="button"
          onClick={handleClearFilters}
          className="rounded-lg border border-gray-700 px-4 py-2 text-gray-300 hover:bg-gray-800"
        >
          Clear
        </button>
      </form>

      {/* Leads Table */}
      <div className="overflow-x-auto rounded-lg border border-gray-700">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-800 text-gray-300">
            <tr>
              <th className="p-4">Name</th>
              <th className="p-4">Email</th>
              <th className="p-4">Company</th>
              <th className="p-4">Status</th>
              <th className="p-4">Source</th>
            </tr>
          </thead>

          <tbody>
            {leads.length > 0 ? (
              leads.map((lead) => (
                <tr key={lead._id} className="border-t border-gray-700">
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => navigate(`/leads/${lead._id}`)}
                      className="font-medium text-blue-400 hover:text-blue-300 hover:underline"
                    >
                      {`${lead.firstName || ""} ${lead.lastName || ""}`.trim() ||
                        "-"}
                    </button>
                  </td>
                  <td className="p-4">{lead.email || "-"}</td>
                  <td className="p-4">{lead.company || "-"}</td>
                  <td className="p-4">{lead.status}</td>
                  <td className="p-4">{lead.source || "-"}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="p-6 text-center text-gray-400">
                  No leads found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination && (
        <div className="mt-4 flex items-center justify-between text-sm text-gray-400">
          <button
            type="button"
            onClick={() =>
              handlePageChange((pagination.currentPage || currentPage) - 1)
            }
            disabled={!pagination.hasPrevPage}
            className="rounded-lg border border-gray-700 px-4 py-2 text-gray-300 hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Previous
          </button>
          <span>
            Page {pagination.currentPage || currentPage} of{" "}
            {pagination.totalPages || 1}
          </span>
          <button
            type="button"
            onClick={() =>
              handlePageChange((pagination.currentPage || currentPage) + 1)
            }
            disabled={!pagination.hasNextPage}
            className="rounded-lg border border-gray-700 px-4 py-2 text-gray-300 hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}

      {/* Total count */}
      {pagination && (
        <p className="mt-4 text-sm text-gray-400">
          Total leads: {pagination.totalLeads}
        </p>
      )}

      <button
        onClick={handleRefresh}
        className="mt-4 rounded-lg border border-gray-700 px-4 py-2 text-sm hover:bg-gray-800"
      >
        Refresh Leads
      </button>
    </div>
  );
}

function LeadDetailsPage({ id }) {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [lead, setLead] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [employees, setEmployees] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    company: "",
    status: "new",
    source: "other",
    notes: "",
    assignedTo: "",
  });

  useEffect(() => {
    let ignore = false;

    const fetchLead = async () => {
      try {
        const result = await getLeadById(id);

        if (!ignore) {
          setLead(result || null);
        }
      } catch (err) {
        if (!ignore) {
          if (err.response?.status === 404) {
            setNotFound(true);
          } else {
            setError(err.response?.data?.message || "Unable to fetch lead.");
          }
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    void fetchLead();

    return () => {
      ignore = true;
    };
  }, [id]);

  const startEditing = async () => {
    setFormError("");

    // Only admins and managers can change lead assignment.
    if (user?.role === "admin" || user?.role === "manager") {
      setEmployeesLoading(true);
      try {
        const result =
          user.role === "admin" ? await getAllUsers() : await getTeamMembers();

        setEmployees(
          (Array.isArray(result) ? result : []).filter(
            (employee) => employee.role === "employee" && employee.isActive,
          ),
        );
      } catch (err) {
        setFormError(
          err.response?.data?.message || "Unable to load employees.",
        );
        setEmployeesLoading(false);
        return;
      }
      setEmployeesLoading(false);
    }

    setFormData({
      firstName: lead.firstName || "",
      lastName: lead.lastName || "",
      email: lead.email || "",
      phone: lead.phone || "",
      company: lead.company || "",
      status: lead.status || "new",
      source: lead.source || "other",
      notes: lead.notes || "",
      assignedTo:
        typeof lead.assignedTo === "object"
          ? lead.assignedTo?._id || ""
          : lead.assignedTo || "",
    });

    setIsEditing(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);

    try {
      const payload = { ...formData };

      // Employees cannot change assignment; only send it for admin/manager.
      if (user?.role === "admin" || user?.role === "manager") {
        payload.assignedTo = payload.assignedTo || null;
      } else {
        delete payload.assignedTo;
      }

      const updatedLead = await updateLead(id, payload);

      setLead(updatedLead);
      setIsEditing(false);
    } catch (err) {
      setFormError(err.response?.data?.message || "Unable to update lead.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleteError("");
    setDeleting(true);

    try {
      await deleteLead(id);
      navigate("/leads", { replace: true });
    } catch (err) {
      setDeleteError(err.response?.data?.message || "Unable to delete lead.");
      setDeleting(false);
    }
  };

  const formatDate = (value) => {
    if (!value) return "-";

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString();
  };

  if (loading) {
    return <p className="text-gray-400">Loading lead...</p>;
  }

  if (notFound) {
    return (
      <div>
        <button
          type="button"
          onClick={() => navigate("/leads")}
          className="mb-6 rounded-lg border border-gray-700 px-4 py-2 text-gray-300 hover:bg-gray-800"
        >
          Back to Leads
        </button>

        <p className="rounded-xl border border-gray-700 bg-gray-800 p-6 text-gray-300">
          Lead not found.
        </p>
      </div>
    );
  }

  if (error) {
    return <p className="text-red-400">{error}</p>;
  }

  if (!lead) {
    return <p className="text-gray-400">Lead not found.</p>;
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate("/leads")}
          className="rounded-lg border border-gray-700 px-4 py-2 text-gray-300 hover:bg-gray-800"
        >
          Back to Leads
        </button>

        {!isEditing && (
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={startEditing}
              className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
            >
              Edit Lead
            </button>

            {(user?.role === "admin" || user?.role === "manager") && (
              <button
                type="button"
                onClick={() => {
                  setDeleteError("");
                  setShowDeleteConfirm(true);
                }}
                className="rounded-lg bg-red-600 px-5 py-2 text-white hover:bg-red-700"
              >
                Delete Lead
              </button>
            )}
          </div>
        )}
      </div>

      {isEditing ? (
        <section className="rounded-xl border border-gray-700 bg-gray-800 p-6 sm:p-8">
          <h1 className="mb-6 text-2xl font-bold text-white">Edit Lead</h1>

          {formError && (
            <p className="mb-4 text-sm text-red-400">{formError}</p>
          )}

          <form onSubmit={handleUpdate} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  First Name *
                </label>
                <input
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  minLength={2}
                  maxLength={50}
                  required
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Last Name *
                </label>
                <input
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  minLength={2}
                  maxLength={50}
                  required
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Phone
                </label>
                <input
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Company
                </label>
                <input
                  name="company"
                  value={formData.company}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Status
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                >
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="qualified">Qualified</option>
                  <option value="converted">Converted</option>
                  <option value="lost">Lost</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Source
                </label>
                <select
                  name="source"
                  value={formData.source}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                >
                  <option value="website">Website</option>
                  <option value="referral">Referral</option>
                  <option value="social_media">Social Media</option>
                  <option value="advertisement">Advertisement</option>
                  <option value="cold_call">Cold Call</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {(user?.role === "admin" || user?.role === "manager") && (
                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Assigned employee
                  </label>
                  <select
                    name="assignedTo"
                    value={formData.assignedTo}
                    onChange={handleChange}
                    disabled={employeesLoading}
                    className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white disabled:opacity-60"
                  >
                    <option value="">
                      {employeesLoading ? "Loading employees..." : "Unassigned"}
                    </option>
                    {employees.map((employee) => (
                      <option key={employee._id} value={employee._id}>
                        {employee.name} ({employee.email})
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-xs text-gray-400">
                    {user.role === "manager"
                      ? "You can assign this lead to an active employee on your team."
                      : "You can assign this lead to any active employee."}
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">Notes</label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                maxLength={1000}
                rows={4}
                className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setFormError("");
                }}
                disabled={saving}
                className="rounded-lg border border-gray-600 px-5 py-2 text-gray-300 hover:bg-gray-700"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      ) : (
        <section className="rounded-xl border border-gray-700 bg-gray-800 p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-white">
            {`${lead.firstName || ""} ${lead.lastName || ""}`.trim() ||
              "Lead details"}
          </h1>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {[
              ["Email", lead.email],
              ["Phone", lead.phone],
              ["Company", lead.company],
              ["Status", lead.status],
              ["Source", lead.source],
              [
                "Assigned employee",
                typeof lead.assignedTo === "object"
                  ? lead.assignedTo?.name || lead.assignedTo?.email
                  : lead.assignedTo,
              ],
              ["Created", formatDate(lead.createdAt)],
              ["Last updated", formatDate(lead.updatedAt)],
            ].map(([label, value]) => (
              <div key={label}>
                <h2 className="text-sm font-medium text-gray-400">{label}</h2>
                <p className="mt-1 wrap-break-words text-white">
                  {value || "-"}
                </p>
              </div>
            ))}

            <div className="sm:col-span-2">
              <h2 className="text-sm font-medium text-gray-400">Notes</h2>
              <p className="mt-1 whitespace-pre-wrap wrap-break-words text-white">
                {lead.notes || "-"}
              </p>
            </div>
          </div>
        </section>
      )}

      {deleteError && (
        <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
          {deleteError}
        </p>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-xl border border-gray-700 bg-gray-800 p-6 shadow-xl">
            <h2 className="text-xl font-semibold text-white">Delete Lead?</h2>

            <p className="mt-3 text-sm leading-6 text-gray-300">
              Are you sure you want to permanently delete{" "}
              <span className="font-semibold text-white">
                {lead.firstName} {lead.lastName}
              </span>
              ? This action cannot be undone.
            </p>

            {deleteError && (
              <p className="mt-4 text-sm text-red-400">{deleteError}</p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeleteError("");
                }}
                className="rounded-lg border border-gray-600 px-4 py-2 text-gray-300 hover:bg-gray-700 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default LeadsPage;
