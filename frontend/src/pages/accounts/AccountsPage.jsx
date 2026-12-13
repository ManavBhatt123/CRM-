import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { getAllUsers, getTeamMembers } from "../../services/user.service";
import {
  getAccounts,
  getAccountById,
  createAccount,
  updateAccount,
  deleteAccount,
} from "../../services/account.service";

const initialFormData = {
  name: "",
  industry: "",
  website: "",
  email: "",
  phone: "",
  address: "",
  description: "",
  owner: "",
};

function AccountsPage() {
  const { id } = useParams();

  return id ? <AccountDetailsPage id={id} /> : <AccountsListPage />;
}

function AccountsListPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [accounts, setAccounts] = useState([]);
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
  const [industryFilter, setIndustryFilter] = useState("");

  const canManage = ["admin", "manager"].includes(user?.role);

  const fetchAccounts = useCallback(async (params = {}) => {
    try {
      const result = await getAccounts({ limit: 10, ...params });

      setAccounts(result.accounts || []);
      setPagination(result.pagination || null);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to fetch accounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    const loadAccounts = async () => {
      try {
        const result = await getAccounts({ page: 1, limit: 10 });

        if (!ignore) {
          setAccounts(result.accounts || []);
          setPagination(result.pagination || null);
          setError("");
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || "Unable to fetch accounts.");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    void loadAccounts();

    return () => {
      ignore = true;
    };
  }, []);

  const getFilterParams = () => {
    const params = {};

    if (searchTerm.trim()) params.search = searchTerm.trim();
    if (industryFilter) params.industry = industryFilter;

    return params;
  };

  const loadEmployees = async () => {
    if (!canManage) return [];

    const result =
      user.role === "admin" ? await getAllUsers() : await getTeamMembers();

    const activeEmployees = (Array.isArray(result) ? result : []).filter(
      (employee) => employee.role === "employee" && employee.isActive,
    );

    setEmployees(activeEmployees);
    return activeEmployees;
  };

  const openForm = async () => {
    setFormError("");
    setFormData(initialFormData);
    setShowForm(true);

    if (canManage) {
      try {
        await loadEmployees();
      } catch (err) {
        setFormError(
          err.response?.data?.message || "Unable to load employees.",
        );
      }
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormLoading(true);

    try {
      const payload = { ...formData };

      if (!payload.owner) delete payload.owner;

      await createAccount(payload);

      setShowForm(false);
      setFormData(initialFormData);
      setSearchTerm("");
      setIndustryFilter("");
      setCurrentPage(1);
      setLoading(true);

      await fetchAccounts({ page: 1 });
    } catch (err) {
      setFormError(err.response?.data?.message || "Unable to create account.");
    } finally {
      setFormLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    setLoading(true);
    setError("");

    fetchAccounts({ ...getFilterParams(), page: 1 });
  };

  const handleClearFilters = () => {
    setSearchTerm("");
    setIndustryFilter("");
    setCurrentPage(1);
    setLoading(true);
    setError("");

    fetchAccounts({ page: 1 });
  };

  const handleRefresh = () => {
    setLoading(true);
    setError("");

    fetchAccounts({
      ...getFilterParams(),
      page: currentPage,
    });
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
    setLoading(true);
    setError("");

    fetchAccounts({
      ...getFilterParams(),
      page,
    });
  };

  if (loading) return <p className="text-gray-400">Loading accounts...</p>;

  if (error) {
    return (
      <div>
        <p className="text-red-400">{error}</p>
        <button
          type="button"
          onClick={handleRefresh}
          className="mt-4 rounded-lg border border-gray-700 px-4 py-2 text-gray-300 hover:bg-gray-800"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Accounts</h1>
          <p className="mt-2 text-gray-400">
            Manage your business accounts and organizations.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openForm}
            className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            + Add Account
          </button>
        )}
      </div>

      {showForm && (
        <div className="mb-8 rounded-xl border border-gray-700 bg-gray-800 p-6">
          <h2 className="mb-5 text-xl font-semibold text-white">
            Create New Account
          </h2>

          {formError && (
            <p className="mb-4 text-sm text-red-400">{formError}</p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Account Name *
                </label>
                <input
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  minLength={2}
                  maxLength={100}
                  required
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Industry
                </label>
                <input
                  name="industry"
                  value={formData.industry}
                  onChange={handleChange}
                  maxLength={100}
                  placeholder="e.g. Technology"
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Website
                </label>
                <input
                  type="url"
                  name="website"
                  value={formData.website}
                  onChange={handleChange}
                  placeholder="https://example.com"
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
                  maxLength={20}
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Address
                </label>
                <input
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  maxLength={300}
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Description
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                maxLength={1000}
                rows={3}
                className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
              />
            </div>

            {user?.role === "admin" && (
              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Account Owner
                </label>
                <select
                  name="owner"
                  value={formData.owner}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                >
                  <option value="">Assign to yourself</option>
                  {employees.map((employee) => (
                    <option key={employee._id} value={employee._id}>
                      {employee.name} ({employee.email})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {user?.role === "manager" && (
              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Account Owner
                </label>
                <select
                  name="owner"
                  value={formData.owner}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                >
                  <option value="">Assign to yourself</option>
                  {employees.map((employee) => (
                    <option key={employee._id} value={employee._id}>
                      {employee.name} ({employee.email})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={formLoading}
                className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {formLoading ? "Creating..." : "Create Account"}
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

      <form onSubmit={handleSearch} className="mb-5 flex flex-wrap gap-3">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search accounts..."
          className="w-full max-w-md rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white outline-none focus:border-blue-500"
        />

        <input
          type="text"
          value={industryFilter}
          onChange={(e) => setIndustryFilter(e.target.value)}
          placeholder="Filter by industry..."
          className="w-full max-w-xs rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white outline-none focus:border-blue-500"
        />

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

      <div className="overflow-x-auto rounded-lg border border-gray-700">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-800 text-gray-300">
            <tr>
              <th className="p-4">Account Name</th>
              <th className="p-4">Industry</th>
              <th className="p-4">Email</th>
              <th className="p-4">Phone</th>
              <th className="p-4">Owner</th>
            </tr>
          </thead>

          <tbody>
            {accounts.length > 0 ? (
              accounts.map((account) => (
                <tr key={account._id} className="border-t border-gray-700">
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => navigate(`/accounts/${account._id}`)}
                      className="font-medium text-blue-400 hover:text-blue-300 hover:underline"
                    >
                      {account.name}
                    </button>
                  </td>
                  <td className="p-4">{account.industry || "-"}</td>
                  <td className="p-4">{account.email || "-"}</td>
                  <td className="p-4">{account.phone || "-"}</td>
                  <td className="p-4">
                    {account.owner?.name ||
                      account.owner?.email ||
                      "Unassigned"}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="p-6 text-center text-gray-400">
                  No accounts found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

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

      {pagination && (
        <p className="mt-4 text-sm text-gray-400">
          Total accounts: {pagination.totalAccounts}
        </p>
      )}

      <button
        type="button"
        onClick={handleRefresh}
        className="mt-4 rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-300 hover:bg-gray-800"
      >
        Refresh Accounts
      </button>
    </div>
  );
}

function AccountDetailsPage({ id }) {
  const navigate = useNavigate();
  const { user } = useAuth();

  const canManage = ["admin", "manager"].includes(user?.role);
  const isAdmin = user?.role === "admin";

  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [employees, setEmployees] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [formData, setFormData] = useState(initialFormData);

  useEffect(() => {
    let ignore = false;

    const fetchAccount = async () => {
      try {
        const result = await getAccountById(id);

        if (!ignore) setAccount(result || null);
      } catch (err) {
        if (!ignore) {
          if (err.response?.status === 404) {
            setNotFound(true);
          } else {
            setError(err.response?.data?.message || "Unable to fetch account.");
          }
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    void fetchAccount();

    return () => {
      ignore = true;
    };
  }, [id]);

  const startEditing = async () => {
    setFormError("");

    if (canManage) {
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
      name: account.name || "",
      industry: account.industry || "",
      website: account.website || "",
      email: account.email || "",
      phone: account.phone || "",
      address: account.address || "",
      description: account.description || "",
      owner:
        typeof account.owner === "object"
          ? account.owner?._id || ""
          : account.owner || "",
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

      if (canManage) {
        payload.owner = payload.owner || (isAdmin ? null : undefined);

        if (payload.owner === undefined) delete payload.owner;
      } else {
        delete payload.owner;
      }

      const updatedAccount = await updateAccount(id, payload);

      setAccount(updatedAccount);
      setIsEditing(false);
    } catch (err) {
      setFormError(err.response?.data?.message || "Unable to update account.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleteError("");
    setDeleting(true);

    try {
      await deleteAccount(id);
      navigate("/accounts", { replace: true });
    } catch (err) {
      setDeleteError(
        err.response?.data?.message || "Unable to delete account.",
      );
      setDeleting(false);
    }
  };

  const formatDate = (value) => {
    if (!value) return "-";

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString();
  };

  if (loading) return <p className="text-gray-400">Loading account...</p>;

  if (notFound) {
    return (
      <div>
        <button
          type="button"
          onClick={() => navigate("/accounts")}
          className="mb-6 rounded-lg border border-gray-700 px-4 py-2 text-gray-300 hover:bg-gray-800"
        >
          Back to Accounts
        </button>

        <p className="rounded-xl border border-gray-700 bg-gray-800 p-6 text-gray-300">
          Account not found.
        </p>
      </div>
    );
  }

  if (error) return <p className="text-red-400">{error}</p>;
  if (!account) return <p className="text-gray-400">Account not found.</p>;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate("/accounts")}
          className="rounded-lg border border-gray-700 px-4 py-2 text-gray-300 hover:bg-gray-800"
        >
          Back to Accounts
        </button>

        {!isEditing && (
          <div className="flex flex-wrap gap-3">
            {canManage && (
              <button
                type="button"
                onClick={startEditing}
                className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
              >
                Edit Account
              </button>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setDeleteError("");
                  setShowDeleteConfirm(true);
                }}
                className="rounded-lg bg-red-600 px-5 py-2 text-white hover:bg-red-700"
              >
                Delete Account
              </button>
            )}
          </div>
        )}
      </div>

      {isEditing ? (
        <section className="rounded-xl border border-gray-700 bg-gray-800 p-6 sm:p-8">
          <h1 className="mb-6 text-2xl font-bold text-white">Edit Account</h1>

          {formError && (
            <p className="mb-4 text-sm text-red-400">{formError}</p>
          )}

          <form onSubmit={handleUpdate} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Account Name *
                </label>
                <input
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  minLength={2}
                  maxLength={100}
                  required
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Industry
                </label>
                <input
                  name="industry"
                  value={formData.industry}
                  onChange={handleChange}
                  maxLength={100}
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Website
                </label>
                <input
                  type="url"
                  name="website"
                  value={formData.website}
                  onChange={handleChange}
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
                  maxLength={20}
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Address
                </label>
                <input
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  maxLength={300}
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Description
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                maxLength={1000}
                rows={4}
                className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white"
              />
            </div>

            {canManage && (
              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Account Owner
                </label>
                <select
                  name="owner"
                  value={formData.owner}
                  onChange={handleChange}
                  disabled={employeesLoading}
                  className="w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2 text-white disabled:opacity-60"
                >
                  {isAdmin && <option value="">Unassigned</option>}

                  {employees.map((employee) => (
                    <option key={employee._id} value={employee._id}>
                      {employee.name} ({employee.email})
                    </option>
                  ))}
                </select>

                <p className="mt-1 text-xs text-gray-400">
                  {employeesLoading
                    ? "Loading employees..."
                    : isAdmin
                      ? "Admins can assign accounts to active employees or leave them unassigned."
                      : "Managers can assign accounts to themselves or active team employees."}
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving || employeesLoading}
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
          <h1 className="text-2xl font-bold text-white">{account.name}</h1>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {[
              ["Industry", account.industry],
              ["Website", account.website],
              ["Email", account.email],
              ["Phone", account.phone],
              ["Address", account.address],
              [
                "Account Owner",
                typeof account.owner === "object"
                  ? account.owner?.name || account.owner?.email
                  : account.owner,
              ],
              ["Created", formatDate(account.createdAt)],
              ["Last updated", formatDate(account.updatedAt)],
            ].map(([label, value]) => (
              <div key={label}>
                <h2 className="text-sm font-medium text-gray-400">{label}</h2>
                <p className="mt-1 wrap-break-words text-white">
                  {value || "-"}
                </p>
              </div>
            ))}

            <div className="sm:col-span-2">
              <h2 className="text-sm font-medium text-gray-400">Description</h2>
              <p className="mt-1 whitespace-pre-wrap wrap-break-words text-white">
                {account.description || "-"}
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
            <h2 className="text-xl font-semibold text-white">
              Delete Account?
            </h2>

            <p className="mt-3 text-sm leading-6 text-gray-300">
              Are you sure you want to permanently delete{" "}
              <span className="font-semibold text-white">{account.name}</span>?
              Accounts with linked contacts, deals, tasks or activities cannot
              be deleted.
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

export default AccountsPage;
