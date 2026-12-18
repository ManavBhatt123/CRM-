import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

import {
  getDeals,
  getDealById,
  createDeal,
  updateDeal,
  deleteDeal,
} from "../../services/deal.service";

import { getAccounts } from "../../services/account.service";
import { getContacts } from "../../services/contact.service";
import { getAllUsers, getTeamMembers } from "../../services/user.service";

const STAGES = [
  { value: "qualification", label: "Qualification" },
  { value: "needs_analysis", label: "Needs Analysis" },
  { value: "proposal", label: "Proposal" },
  { value: "negotiation", label: "Negotiation" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
];

const inputClass =
  "w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2.5 text-sm text-white outline-none transition focus:border-blue-500";

const buttonPrimary =
  "rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50";

const buttonSecondary =
  "rounded-lg border border-gray-700 px-4 py-2 text-sm font-medium text-gray-300 transition hover:bg-gray-800";

const getId = (value) => {
  if (!value) return "";
  return typeof value === "object" ? value._id || value.id || "" : value;
};

const getPersonName = (person) => {
  if (!person) return "Unassigned";
  return person.name || person.fullName || person.email || "Unknown";
};

const getContactName = (contact) => {
  if (!contact) return "No contact";

  return (
    `${contact.firstName || ""} ${contact.lastName || ""}`.trim() ||
    contact.email ||
    "Unknown contact"
  );
};

const formatCurrency = (value, currency = "INR") => {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency || "INR",
      maximumFractionDigits: 0,
    }).format(Number(value || 0));
  } catch {
    return `${currency || "INR"} ${Number(value || 0).toLocaleString("en-IN")}`;
  }
};

const formatDate = (value) => {
  if (!value) return "Not set";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not set";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const toDateInputValue = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const toISODateTime = (value) => {
  if (!value) return null;

  return new Date(`${value}T12:00:00`).toISOString();
};

const getStageLabel = (stage) =>
  STAGES.find((item) => item.value === stage)?.label || stage || "Unknown";

const getStageClass = (stage) => {
  const classes = {
    qualification: "bg-gray-500/15 text-gray-300",
    needs_analysis: "bg-purple-500/15 text-purple-300",
    proposal: "bg-blue-500/15 text-blue-300",
    negotiation: "bg-yellow-500/15 text-yellow-300",
    won: "bg-green-500/15 text-green-300",
    lost: "bg-red-500/15 text-red-300",
  };

  return classes[stage] || "bg-gray-500/15 text-gray-300";
};

function FormField({ label, children, required = false }) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-gray-300">
        {label}
        {required && <span className="ml-1 text-red-400">*</span>}
      </label>
      {children}
    </div>
  );
}

function DetailItem({ label, value }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
        {label}
      </p>
      <div className="text-sm text-gray-200">{value || "—"}</div>
    </div>
  );
}

function DealsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const role = user?.role?.toLowerCase();
  const isAdmin = role === "admin";
  const isManager = role === "manager";
  const canManage = isAdmin || isManager;

  const [deals, setDeals] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("");
  const [page, setPage] = useState(1);

  const [accounts, setAccounts] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [users, setUsers] = useState([]);

  const [selectedDeal, setSelectedDeal] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    value: "",
    currency: "INR",
    stage: "qualification",
    expectedCloseDate: "",
    account: "",
    contact: "",
    owner: "",
  });

  const filteredContacts = useMemo(() => {
    if (!formData.account) return contacts;

    return contacts.filter(
      (contact) => getId(contact.account) === formData.account,
    );
  }, [contacts, formData.account]);

  const loadDeals = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getDeals({
        page,
        limit: 10,
        search: search.trim() || undefined,
        stage: stageFilter || undefined,
      });

      setDeals(result?.deals || []);
      setPagination(
        result?.pagination || {
          page: 1,
          limit: 10,
          total: 0,
          totalPages: 1,
        },
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load deals.");
    } finally {
      setLoading(false);
    }
  }, [page, search, stageFilter]);

  const loadOptions = useCallback(async () => {
    try {
      const [accountResult, contactResult] = await Promise.all([
        getAccounts({ limit: 100 }),
        getContacts({ limit: 100 }),
      ]);

      setAccounts(accountResult?.accounts || []);
      setContacts(contactResult?.contacts || []);

      if (isAdmin) {
        const userResult = await getAllUsers();
        setUsers(
          Array.isArray(userResult) ? userResult : userResult?.users || [],
        );
      } else if (isManager) {
        const teamResult = await getTeamMembers();
        const teamUsers = Array.isArray(teamResult)
          ? teamResult
          : teamResult?.users || teamResult?.teamMembers || [];

        const currentUserExists = teamUsers.some(
          (member) => getId(member) === getId(user),
        );

        setUsers(
          currentUserExists ? teamUsers : [...teamUsers, user].filter(Boolean),
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load deal form options.",
      );
    }
  }, [isAdmin, isManager, user]);

  const loadDealDetails = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const deal = await getDealById(id);
      setSelectedDeal(deal);
    } catch (err) {
      setSelectedDeal(null);
      setError(err.response?.data?.message || "Failed to load deal details.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadDealDetails();
    }
  }, [id, loadDealDetails]);

  useEffect(() => {
    if (!id) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadDeals();
    }
  }, [id, loadDeals]);

  useEffect(() => {
    if (canManage) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadOptions();
    }
  }, [canManage, loadOptions]);

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      value: "",
      currency: "INR",
      stage: "qualification",
      expectedCloseDate: "",
      account: "",
      contact: "",
      owner: getId(user),
    });

    setEditingDeal(null);
    setError("");
  };

  const openCreateForm = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEditForm = (deal) => {
    setEditingDeal(deal);

    setFormData({
      title: deal.title || "",
      description: deal.description || "",
      value: String(deal.value ?? ""),
      currency: deal.currency || "INR",
      stage: deal.stage || "qualification",
      expectedCloseDate: toDateInputValue(deal.expectedCloseDate),
      account: getId(deal.account),
      contact: getId(deal.contact),
      owner: getId(deal.owner) || getId(user),
    });

    setError("");
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    resetForm();
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => {
      if (name === "account") {
        const selectedContact = contacts.find(
          (contact) => getId(contact) === previous.contact,
        );

        const contactStillMatches =
          !value ||
          !selectedContact ||
          getId(selectedContact.account) === value;

        return {
          ...previous,
          account: value,
          contact: contactStillMatches ? previous.contact : "",
        };
      }

      return { ...previous, [name]: value };
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        value: Number(formData.value),
        currency: formData.currency.trim().toUpperCase(),
        stage: formData.stage,
        expectedCloseDate: toISODateTime(formData.expectedCloseDate),
        ...(formData.account ? { account: formData.account } : {}),
        ...(formData.contact ? { contact: formData.contact } : {}),
      };

      if (formData.owner) {
        payload.owner = formData.owner;
      } else if (isAdmin) {
        payload.owner = null;
      }

      if (editingDeal) {
        await updateDeal(editingDeal._id, payload);
        setSuccess("Deal updated successfully.");
      } else {
        await createDeal(payload);
        setSuccess("Deal created successfully.");
      }

      closeForm();

      if (id) {
        await loadDealDetails();
      } else {
        await loadDeals();
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save deal.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (dealId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this deal? This action cannot be undone.",
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setError("");
      setSuccess("");

      await deleteDeal(dealId);

      setSuccess("Deal deleted successfully.");
      setSelectedDeal(null);
      navigate("/deals");
      await loadDeals();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete deal.");
    } finally {
      setDeleting(false);
    }
  };

  const openDetails = (dealId) => {
    navigate(`/deals/${dealId}`);
  };

  const goBack = () => {
    setSelectedDeal(null);
    navigate("/deals");
  };

  const totalPipelineValue = deals
    .filter((deal) => !["won", "lost"].includes(deal.stage))
    .reduce((total, deal) => total + Number(deal.value || 0), 0);

  const wonValue = deals
    .filter((deal) => deal.stage === "won")
    .reduce((total, deal) => total + Number(deal.value || 0), 0);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-gray-400">
        Loading deals...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-300">
          {success}
        </div>
      )}

      {id && selectedDeal ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button onClick={goBack} className={buttonSecondary}>
              ← Back to Deals
            </button>

            <div className="flex gap-2">
              {canManage && (
                <button
                  onClick={() => openEditForm(selectedDeal)}
                  className={buttonPrimary}
                >
                  Edit Deal
                </button>
              )}

              {isAdmin && (
                <button
                  onClick={() => handleDelete(selectedDeal._id)}
                  disabled={deleting}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
                >
                  {deleting ? "Deleting..." : "Delete Deal"}
                </button>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="mb-2 text-sm text-gray-500">Deal Details</p>
                <h1 className="text-2xl font-semibold text-white">
                  {selectedDeal.title}
                </h1>
                <p className="mt-2 text-sm text-gray-400">
                  {selectedDeal.description || "No description provided."}
                </p>
              </div>

              <span
                data-stage={selectedDeal.stage}
                className={`deal-stage-badge rounded-full px-3 py-1.5 text-xs font-medium ${getStageClass(
                  selectedDeal.stage,
                )}`}
              >
                {getStageLabel(selectedDeal.stage)}
              </span>
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <DetailItem
                label="Deal Value"
                value={formatCurrency(
                  selectedDeal.value,
                  selectedDeal.currency,
                )}
              />

              <DetailItem
                label="Stage"
                value={getStageLabel(selectedDeal.stage)}
              />

              <DetailItem
                label="Expected Close Date"
                value={formatDate(selectedDeal.expectedCloseDate)}
              />

              <DetailItem
                label="Account"
                value={selectedDeal.account?.name || "No account linked"}
              />

              <DetailItem
                label="Contact"
                value={getContactName(selectedDeal.contact)}
              />

              <DetailItem
                label="Owner"
                value={getPersonName(selectedDeal.owner)}
              />

              <DetailItem
                label="Currency"
                value={selectedDeal.currency || "INR"}
              />

              <DetailItem
                label="Created"
                value={formatDate(selectedDeal.createdAt)}
              />

              <DetailItem
                label="Last Updated"
                value={formatDate(selectedDeal.updatedAt)}
              />
            </div>
          </div>
        </div>
      ) : id ? (
        <div className="rounded-xl border border-gray-800 bg-gray-900 p-8 text-center">
          <p className="text-gray-300">
            Deal not found or you do not have access.
          </p>
          <button onClick={goBack} className={`${buttonPrimary} mt-4`}>
            Back to Deals
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-white">Deals</h1>
              <p className="mt-1 text-sm text-gray-400">
                Track opportunities, deal values, and sales progress.
              </p>
            </div>

            {canManage && (
              <button onClick={openCreateForm} className={buttonPrimary}>
                + Create Deal
              </button>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
              <p className="text-sm text-gray-400">Deals on this page</p>
              <p className="mt-2 text-2xl font-semibold text-white">
                {deals.length}
              </p>
            </div>

            <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
              <p className="text-sm text-gray-400">Open Pipeline Value</p>
              <p className="mt-2 text-2xl font-semibold text-white">
                {formatCurrency(totalPipelineValue)}
              </p>
            </div>

            <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
              <p className="text-sm text-gray-400">Won Value on this page</p>
              <p className="mt-2 text-2xl font-semibold text-green-400">
                {formatCurrency(wonValue)}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              placeholder="Search deals..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              className={`${inputClass} sm:max-w-sm`}
            />

            <select
              value={stageFilter}
              onChange={(event) => {
                setStageFilter(event.target.value);
                setPage(1);
              }}
              className={`${inputClass} sm:max-w-xs`}
            >
              <option value="">All stages</option>
              {STAGES.map((stage) => (
                <option key={stage.value} value={stage.value}>
                  {stage.label}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-hidden rounded-xl border border-gray-800 bg-gray-900">
            <div className="overflow-x-auto">
              <table className="w-full min-w-237.5 text-left text-sm">
                <thead className="border-b border-gray-800 bg-gray-950/60 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-4 font-medium">Deal</th>
                    <th className="px-5 py-4 font-medium">Account</th>
                    <th className="px-5 py-4 font-medium">Contact</th>
                    <th className="px-5 py-4 font-medium">Value</th>
                    <th className="px-5 py-4 font-medium">Stage</th>
                    <th className="px-5 py-4 font-medium">Close Date</th>
                    <th className="px-5 py-4 font-medium">Owner</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-800">
                  {deals.map((deal) => (
                    <tr
                      key={deal._id}
                      className="cursor-pointer transition hover:bg-gray-800/50"
                      onClick={() => openDetails(deal._id)}
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium text-white">{deal.title}</p>
                        <p className="mt-1 max-w-55 truncate text-xs text-gray-500">
                          {deal.description || "No description"}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {deal.account?.name || "—"}
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {getContactName(deal.contact)}
                      </td>

                      <td className="px-5 py-4 font-medium text-white">
                        {formatCurrency(deal.value, deal.currency)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          data-stage={deal.stage}
                          className={`deal-stage-badge rounded-full px-2.5 py-1 text-xs font-medium ${getStageClass(
                            deal.stage,
                          )}`}
                        >
                          {getStageLabel(deal.stage)}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {formatDate(deal.expectedCloseDate)}
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {getPersonName(deal.owner)}
                      </td>
                    </tr>
                  ))}

                  {!deals.length && (
                    <tr>
                      <td
                        colSpan="7"
                        className="px-5 py-12 text-center text-gray-500"
                      >
                        {search || stageFilter
                          ? "No deals match your filters."
                          : "No deals found. Create your first deal to get started."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-800 px-5 py-4">
              <p className="text-sm text-gray-500">
                {pagination.totalDeals || 0} total deals
              </p>

              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    setPage((previous) => Math.max(1, previous - 1))
                  }
                  disabled={page <= 1}
                  className={buttonSecondary}
                >
                  Previous
                </button>

                <span className="px-2 text-sm text-gray-400">
                  Page {pagination.currentPage || page} of of{" "}
                  {pagination.totalPages || 1}
                </span>

                <button
                  onClick={() =>
                    setPage((previous) =>
                      Math.min(pagination.totalPages || 1, previous + 1),
                    )
                  }
                  disabled={page >= (pagination.totalPages || 1)}
                  className={buttonSecondary}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
          <div className="my-8 w-full max-w-2xl rounded-xl border border-gray-800 bg-gray-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-800 px-6 py-4">
              <h2 className="text-lg font-semibold text-white">
                {editingDeal ? "Edit Deal" : "Create Deal"}
              </h2>

              <button
                onClick={closeForm}
                className="text-xl text-gray-400 hover:text-white"
                aria-label="Close form"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <FormField label="Deal Title" required>
                    <input
                      name="title"
                      value={formData.title}
                      onChange={handleFormChange}
                      required
                      minLength={2}
                      maxLength={150}
                      placeholder="Enter deal title"
                      className={inputClass}
                    />
                  </FormField>
                </div>

                <FormField label="Deal Value" required>
                  <input
                    type="number"
                    name="value"
                    value={formData.value}
                    onChange={handleFormChange}
                    required
                    min="0"
                    step="0.01"
                    placeholder="Enter deal value"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Currency">
                  <input
                    name="currency"
                    value={formData.currency}
                    onChange={handleFormChange}
                    required
                    minLength={3}
                    maxLength={3}
                    placeholder="INR"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Stage" required>
                  <select
                    name="stage"
                    value={formData.stage}
                    onChange={handleFormChange}
                    className={inputClass}
                  >
                    {STAGES.map((stage) => (
                      <option key={stage.value} value={stage.value}>
                        {stage.label}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Expected Close Date">
                  <input
                    type="date"
                    name="expectedCloseDate"
                    value={formData.expectedCloseDate}
                    onChange={handleFormChange}
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Account">
                  <select
                    name="account"
                    value={formData.account}
                    onChange={handleFormChange}
                    className={inputClass}
                  >
                    <option value="">No account linked</option>
                    {accounts.map((account) => (
                      <option key={account._id} value={account._id}>
                        {account.name}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Contact">
                  <select
                    name="contact"
                    value={formData.contact}
                    onChange={handleFormChange}
                    className={inputClass}
                  >
                    <option value="">No contact linked</option>
                    {filteredContacts.map((contact) => (
                      <option key={contact._id} value={contact._id}>
                        {getContactName(contact)}
                      </option>
                    ))}
                  </select>
                  {formData.account && (
                    <p className="mt-1 text-xs text-gray-500">
                      Showing contacts linked to the selected account.
                    </p>
                  )}
                </FormField>

                {canManage && (
                  <div className="sm:col-span-2">
                    <FormField label="Deal Owner">
                      <select
                        name="owner"
                        value={formData.owner}
                        onChange={handleFormChange}
                        className={inputClass}
                      >
                        {isAdmin && <option value="">Unassigned</option>}

                        {users.map((member) => (
                          <option key={member._id} value={member._id}>
                            {getPersonName(member)}
                          </option>
                        ))}
                      </select>
                    </FormField>
                  </div>
                )}

                <div className="sm:col-span-2">
                  <FormField label="Description">
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleFormChange}
                      rows={4}
                      maxLength={1000}
                      placeholder="Add details about this deal..."
                      className={inputClass}
                    />
                  </FormField>
                </div>
              </div>

              {error && (
                <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-gray-800 pt-4">
                <button
                  type="button"
                  onClick={closeForm}
                  className={buttonSecondary}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className={buttonPrimary}
                >
                  {saving
                    ? "Saving..."
                    : editingDeal
                      ? "Update Deal"
                      : "Create Deal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default DealsPage;
