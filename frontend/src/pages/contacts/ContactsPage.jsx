import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { getAllUsers, getTeamMembers } from "../../services/user.service";
import { getAccounts } from "../../services/account.service";
import {
  getContacts,
  getContactById,
  createContact,
  updateContact,
  deleteContact,
} from "../../services/contact.service";

const initialFormData = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  jobTitle: "",
  account: "",
  owner: "",
  notes: "",
};

function ContactsPage() {
  const { id } = useParams();

  return id ? <ContactDetailsPage /> : <ContactsListPage />;
}

// --------------------------------------------------
// CONTACT LIST PAGE
// --------------------------------------------------

function ContactsListPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const role = user?.role;
  const canCreate = role === "admin" || role === "manager";

  const [contacts, setContacts] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  const [search, setSearch] = useState("");
  const [accountFilter, setAccountFilter] = useState("");
  const [page, setPage] = useState(1);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState(initialFormData);

  const loadContacts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getContacts({
        page,
        limit: 10,
        search,
        account: accountFilter,
      });

      setContacts(result.contacts || []);
      setPagination(result.pagination || {});
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load contacts.");
    } finally {
      setLoading(false);
    }
  }, [page, search, accountFilter]);

  const loadFormOptions = useCallback(async () => {
    try {
      const accountResult = await getAccounts({ limit: 100 });
      setAccounts(accountResult.accounts || []);

      if (role === "admin") {
        const result = await getAllUsers();
        setUsers((result || []).filter((item) => item.isActive));
      } else if (role === "manager") {
        const result = await getTeamMembers();
        setUsers(result || []);
      }
    } catch (err) {
      console.error("Failed to load contact form options:", err);
    }
  }, [role]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadContacts();
  }, [loadContacts]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadFormOptions();
  }, [loadFormOptions]);

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const openCreateModal = () => {
    setFormData(initialFormData);
    setFormError("");
    setShowCreateModal(true);
  };

  const closeCreateModal = () => {
    if (saving) return;

    setShowCreateModal(false);
    setFormData(initialFormData);
    setFormError("");
  };

  const handleCreateContact = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setFormError("");

      const payload = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        jobTitle: formData.jobTitle.trim(),
        notes: formData.notes.trim(),
      };

      if (formData.account) {
        payload.account = formData.account;
      }

      if (formData.owner) {
        payload.owner = formData.owner;
      }

      await createContact(payload);

      setShowCreateModal(false);
      setFormData(initialFormData);
      setPage(1);

      if (page === 1) {
        await loadContacts();
      }
    } catch (err) {
      setFormError(err.response?.data?.message || "Failed to create contact.");
    } finally {
      setSaving(false);
    }
  };

  const totalPages = pagination.totalPages || 1;

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Contacts</h1>
          <p className="mt-1 text-sm text-gray-400">
            Manage your business relationships and contact information.
          </p>
        </div>

        {canCreate && (
          <button
            onClick={openCreateModal}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            + Add Contact
          </button>
        )}
      </div>

      {/* SUMMARY */}
      <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
        <p className="text-sm text-gray-400">Total Contacts</p>
        <p className="mt-2 text-3xl font-bold text-white">
          {pagination.totalContacts ?? contacts.length}
        </p>
      </div>

      {/* SEARCH AND FILTER */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Search name, email, phone or job title..."
          className="w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-blue-500"
        />

        <select
          value={accountFilter}
          onChange={(event) => {
            setAccountFilter(event.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-gray-700 bg-gray-900 px-4 py-3 text-sm text-white outline-none focus:border-blue-500 sm:w-64"
        >
          <option value="">All Accounts</option>
          {accounts.map((account) => (
            <option key={account._id} value={account._id}>
              {account.name}
            </option>
          ))}
        </select>
      </div>

      {/* ERROR */}
      {error && (
        <div className="rounded-lg border border-red-800 bg-red-950/40 p-4 text-sm text-red-300">
          {error}
          <button
            onClick={loadContacts}
            className="ml-3 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* CONTACT TABLE */}
      <div className="overflow-hidden rounded-xl border border-gray-800 bg-gray-900">
        <div className="border-b border-gray-800 px-5 py-4">
          <h2 className="font-semibold text-white">All Contacts</h2>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-gray-400">
            Loading contacts...
          </div>
        ) : contacts.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-medium text-gray-300">No contacts found</p>
            <p className="mt-1 text-sm text-gray-500">
              Try changing your search or account filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-212.5 text-left text-sm">
              <thead className="border-b border-gray-800 bg-gray-950/60 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4">Contact</th>
                  <th className="px-5 py-4">Job Title</th>
                  <th className="px-5 py-4">Account</th>
                  <th className="px-5 py-4">Phone</th>
                  <th className="px-5 py-4">Owner</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-800">
                {contacts.map((contact) => (
                  <tr
                    key={contact._id}
                    onClick={() => navigate(`/contacts/${contact._id}`)}
                    className="cursor-pointer transition hover:bg-gray-800/50"
                  >
                    <td className="px-5 py-4">
                      <p className="font-medium text-white">
                        {contact.firstName} {contact.lastName}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {contact.email || "No email"}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-gray-300">
                      {contact.jobTitle || "—"}
                    </td>

                    <td className="px-5 py-4 text-gray-300">
                      {contact.account?.name || "No account"}
                    </td>

                    <td className="px-5 py-4 text-gray-300">
                      {contact.phone || "—"}
                    </td>

                    <td className="px-5 py-4 text-gray-300">
                      {contact.owner?.name || contact.owner?.email || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* PAGINATION */}
        {!loading && contacts.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-gray-800 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-500">
              Page {pagination.currentPage || page} of {totalPages}
              {" · "}
              {pagination.totalContacts ?? contacts.length} contacts
            </p>

            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((previous) => previous - 1)}
                className="rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-300 hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <button
                disabled={page >= totalPages}
                onClick={() => setPage((previous) => previous + 1)}
                className="rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-300 hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CREATE CONTACT MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
          <div className="my-8 w-full max-w-2xl rounded-xl border border-gray-700 bg-gray-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-800 px-6 py-4">
              <h2 className="text-lg font-semibold text-white">
                Create Contact
              </h2>

              <button
                onClick={closeCreateModal}
                className="text-xl text-gray-400 hover:text-white"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreateContact} className="space-y-5 p-6">
              {formError && (
                <div className="rounded-lg border border-red-800 bg-red-950/40 p-3 text-sm text-red-300">
                  {formError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="First Name *">
                  <input
                    required
                    minLength={2}
                    maxLength={50}
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    className={inputClass}
                    placeholder="First name"
                  />
                </FormField>

                <FormField label="Last Name *">
                  <input
                    required
                    minLength={2}
                    maxLength={50}
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    className={inputClass}
                    placeholder="Last name"
                  />
                </FormField>

                <FormField label="Email">
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className={inputClass}
                    placeholder="name@company.com"
                  />
                </FormField>

                <FormField label="Phone">
                  <input
                    name="phone"
                    maxLength={20}
                    value={formData.phone}
                    onChange={handleInputChange}
                    className={inputClass}
                    placeholder="Phone number"
                  />
                </FormField>

                <FormField label="Job Title">
                  <input
                    name="jobTitle"
                    maxLength={100}
                    value={formData.jobTitle}
                    onChange={handleInputChange}
                    className={inputClass}
                    placeholder="e.g. Sales Director"
                  />
                </FormField>

                <FormField label="Linked Account">
                  <select
                    name="account"
                    value={formData.account}
                    onChange={handleInputChange}
                    className={inputClass}
                  >
                    <option value="">No linked account</option>
                    {accounts.map((account) => (
                      <option key={account._id} value={account._id}>
                        {account.name}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Contact Owner">
                  <select
                    name="owner"
                    value={formData.owner}
                    onChange={handleInputChange}
                    className={inputClass}
                  >
                    <option value="">Assign to yourself</option>
                    {users.map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.name || item.email} ({item.role})
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>

              <FormField label="Notes">
                <textarea
                  name="notes"
                  maxLength={1000}
                  rows={4}
                  value={formData.notes}
                  onChange={handleInputChange}
                  className={inputClass}
                  placeholder="Additional information about this contact..."
                />
              </FormField>

              <div className="flex justify-end gap-3 border-t border-gray-800 pt-4">
                <button
                  type="button"
                  onClick={closeCreateModal}
                  disabled={saving}
                  className="rounded-lg border border-gray-700 px-5 py-2.5 text-sm text-gray-300 hover:bg-gray-800 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create Contact"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------
// CONTACT DETAILS PAGE
// --------------------------------------------------

function ContactDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const role = user?.role;
  const canEdit = role === "admin" || role === "manager";
  const canDelete = role === "admin";

  const [contact, setContact] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [users, setUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [formData, setFormData] = useState(initialFormData);

  const loadContact = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getContactById(id);

      setContact(result);
      setFormData({
        firstName: result.firstName || "",
        lastName: result.lastName || "",
        email: result.email || "",
        phone: result.phone || "",
        jobTitle: result.jobTitle || "",
        account: result.account?._id || "",
        owner: result.owner?._id || "",
        notes: result.notes || "",
      });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load contact.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadEditOptions = useCallback(async () => {
    try {
      const accountResult = await getAccounts({ limit: 100 });
      setAccounts(accountResult.accounts || []);

      if (role === "admin") {
        const result = await getAllUsers();
        setUsers((result || []).filter((item) => item.isActive));
      } else if (role === "manager") {
        const result = await getTeamMembers();
        const team = result || [];

        const managerOption = user ? [{ ...user, _id: user._id }] : [];

        const combined = [...managerOption, ...team];
        const uniqueUsers = combined.filter(
          (item, index, array) =>
            array.findIndex((candidate) => candidate._id === item._id) ===
            index,
        );

        setUsers(uniqueUsers);
      }
    } catch (err) {
      console.error("Failed to load edit options:", err);
    }
  }, [role, user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadContact();
  }, [loadContact]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadEditOptions();
  }, [loadEditOptions]);
  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleUpdateContact = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setFormError("");

      const payload = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        jobTitle: formData.jobTitle.trim(),
        notes: formData.notes.trim(),
        account: formData.account || null,
      };

      if (formData.owner) {
        payload.owner = formData.owner;
      } else if (role === "admin") {
        payload.owner = null;
      }

      const updated = await updateContact(id, payload);

      setContact(updated);
      setFormData({
        firstName: updated.firstName || "",
        lastName: updated.lastName || "",
        email: updated.email || "",
        phone: updated.phone || "",
        jobTitle: updated.jobTitle || "",
        account: updated.account?._id || "",
        owner: updated.owner?._id || "",
        notes: updated.notes || "",
      });

      setIsEditing(false);
    } catch (err) {
      setFormError(err.response?.data?.message || "Failed to update contact.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteContact = async () => {
    try {
      setDeleting(true);
      await deleteContact(id);
      navigate("/contacts");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete contact.");
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  };

  const cancelEditing = () => {
    if (!contact) return;

    setFormData({
      firstName: contact.firstName || "",
      lastName: contact.lastName || "",
      email: contact.email || "",
      phone: contact.phone || "",
      jobTitle: contact.jobTitle || "",
      account: contact.account?._id || "",
      owner: contact.owner?._id || "",
      notes: contact.notes || "",
    });

    setFormError("");
    setIsEditing(false);
  };

  if (loading) {
    return (
      <div className="p-10 text-center text-gray-400">Loading contact...</div>
    );
  }

  if (error && !contact) {
    return (
      <div className="space-y-4">
        <p className="rounded-lg border border-red-800 bg-red-950/40 p-4 text-red-300">
          {error}
        </p>
        <button
          onClick={() => navigate("/contacts")}
          className="rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-300 hover:bg-gray-800"
        >
          Back to Contacts
        </button>
      </div>
    );
  }

  if (!contact) return null;

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <button
            onClick={() => navigate("/contacts")}
            className="mb-3 text-sm text-blue-400 hover:text-blue-300"
          >
            ← Back to Contacts
          </button>

          <h1 className="text-2xl font-bold text-white">
            {contact.firstName} {contact.lastName}
          </h1>

          <p className="mt-1 text-sm text-gray-400">
            {contact.jobTitle || "Contact Details"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canEdit && !isEditing && (
            <button
              onClick={() => {
                setFormError("");
                setIsEditing(true);
              }}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              Edit Contact
            </button>
          )}

          {canDelete && (
            <button
              onClick={() => setShowDeleteModal(true)}
              className="rounded-lg border border-red-800 px-5 py-2.5 text-sm font-medium text-red-400 hover:bg-red-950/40"
            >
              Delete Contact
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-800 bg-red-950/40 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* EDIT FORM */}
      {isEditing ? (
        <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
          <h2 className="mb-6 text-lg font-semibold text-white">
            Edit Contact
          </h2>

          <form onSubmit={handleUpdateContact} className="space-y-5">
            {formError && (
              <div className="rounded-lg border border-red-800 bg-red-950/40 p-3 text-sm text-red-300">
                {formError}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="First Name *">
                <input
                  required
                  minLength={2}
                  maxLength={50}
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </FormField>

              <FormField label="Last Name *">
                <input
                  required
                  minLength={2}
                  maxLength={50}
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </FormField>

              <FormField label="Email">
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </FormField>

              <FormField label="Phone">
                <input
                  name="phone"
                  maxLength={20}
                  value={formData.phone}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </FormField>

              <FormField label="Job Title">
                <input
                  name="jobTitle"
                  maxLength={100}
                  value={formData.jobTitle}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </FormField>

              <FormField label="Linked Account">
                <select
                  name="account"
                  value={formData.account}
                  onChange={handleInputChange}
                  className={inputClass}
                >
                  <option value="">No linked account</option>
                  {accounts.map((account) => (
                    <option key={account._id} value={account._id}>
                      {account.name}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Contact Owner">
                <select
                  name="owner"
                  value={formData.owner}
                  onChange={handleInputChange}
                  className={inputClass}
                >
                  {role === "admin" && <option value="">Unassigned</option>}

                  {users.map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.name || item.email} ({item.role})
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <FormField label="Notes">
              <textarea
                name="notes"
                maxLength={1000}
                rows={4}
                value={formData.notes}
                onChange={handleInputChange}
                className={inputClass}
              />
            </FormField>

            <div className="flex justify-end gap-3 border-t border-gray-800 pt-4">
              <button
                type="button"
                onClick={cancelEditing}
                disabled={saving}
                className="rounded-lg border border-gray-700 px-5 py-2.5 text-sm text-gray-300 hover:bg-gray-800 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <>
          {/* CONTACT INFORMATION */}
          <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
            <h2 className="mb-6 text-lg font-semibold text-white">
              Contact Information
            </h2>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <DetailItem label="First Name" value={contact.firstName} />
              <DetailItem label="Last Name" value={contact.lastName} />
              <DetailItem label="Email" value={contact.email} />
              <DetailItem label="Phone" value={contact.phone} />
              <DetailItem label="Job Title" value={contact.jobTitle} />
              <DetailItem
                label="Owner"
                value={
                  contact.owner?.name || contact.owner?.email || "Unassigned"
                }
              />
            </div>
          </div>

          {/* ACCOUNT INFORMATION */}
          <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
            <h2 className="mb-6 text-lg font-semibold text-white">
              Linked Account
            </h2>

            {contact.account ? (
              <div>
                <button
                  onClick={() => navigate(`/accounts/${contact.account._id}`)}
                  className="font-medium text-blue-400 hover:text-blue-300"
                >
                  {contact.account.name}
                </button>

                <p className="mt-2 text-sm text-gray-400">
                  {contact.account.industry || "No industry specified"}
                </p>
              </div>
            ) : (
              <p className="text-sm text-gray-500">
                This contact is not linked to an account.
              </p>
            )}
          </div>

          {/* NOTES */}
          <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
            <h2 className="mb-4 text-lg font-semibold text-white">Notes</h2>

            <p className="whitespace-pre-wrap wrap-break-words text-sm leading-6 text-gray-300">
              {contact.notes || "No notes added."}
            </p>
          </div>

          {/* TIMESTAMPS */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
              <p className="text-xs text-gray-500">Created At</p>
              <p className="mt-2 text-sm text-gray-300">
                {contact.createdAt
                  ? new Date(contact.createdAt).toLocaleString()
                  : "—"}
              </p>
            </div>

            <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
              <p className="text-xs text-gray-500">Last Updated</p>
              <p className="mt-2 text-sm text-gray-300">
                {contact.updatedAt
                  ? new Date(contact.updatedAt).toLocaleString()
                  : "—"}
              </p>
            </div>
          </div>
        </>
      )}

      {/* DELETE CONFIRMATION */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-xl border border-gray-700 bg-gray-900 p-6 shadow-2xl">
            <h2 className="text-lg font-semibold text-white">
              Delete Contact?
            </h2>

            <p className="mt-3 text-sm leading-6 text-gray-400">
              Are you sure you want to delete{" "}
              <span className="font-medium text-white">
                {contact.firstName} {contact.lastName}
              </span>
              ? This action cannot be undone.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                disabled={deleting}
                className="rounded-lg border border-gray-700 px-4 py-2.5 text-sm text-gray-300 hover:bg-gray-800 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                onClick={handleDeleteContact}
                disabled={deleting}
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete Contact"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------
// REUSABLE FORM AND DETAIL COMPONENTS
// --------------------------------------------------

const inputClass =
  "w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2.5 text-sm text-white outline-none placeholder:text-gray-600 focus:border-blue-500";

function FormField({ label, children }) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-300">{label}</label>
      {children}
    </div>
  );
}

function DetailItem({ label, value }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
        {label}
      </p>
      <p className="mt-2 wrap-break-words text-sm text-gray-200">
        {value || "—"}
      </p>
    </div>
  );
}

export default ContactsPage;
