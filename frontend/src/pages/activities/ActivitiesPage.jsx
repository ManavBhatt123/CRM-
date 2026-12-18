import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

import {
  getActivities,
  getActivityById,
  createActivity,
  updateActivity,
  deleteActivity,
} from "../../services/activity.service";

import { getLeads } from "../../services/lead.service";
import { getContacts } from "../../services/contact.service";
import { getAccounts } from "../../services/account.service";
import { getDeals } from "../../services/deal.service";

const activityTypes = [
  { value: "call", label: "Call" },
  { value: "meeting", label: "Meeting" },
  { value: "email", label: "Email" },
  { value: "note", label: "Note" },
];

const relatedTypes = [
  { value: "lead", label: "Lead" },
  { value: "contact", label: "Contact" },
  { value: "account", label: "Account" },
  { value: "deal", label: "Deal" },
];

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getId = (value) => {
  if (!value) return "";
  return String(value._id || value.id || value);
};

const getRelatedName = (activity, options = {}) => {
  const type = activity.relatedTo;
  const id = getId(activity.relatedId);

  const item = (options[type] || []).find((record) => getId(record) === id);

  if (!item) return `${type || "Record"} (${id.slice(-6)})`;

  if (type === "lead") {
    return `${item.firstName || ""} ${item.lastName || ""}`.trim();
  }

  if (type === "contact") {
    return `${item.firstName || ""} ${item.lastName || ""}`.trim();
  }

  return item.name || item.title || "Related record";
};

function ActivityForm({ initialData, options, onSubmit, onCancel, saving }) {
  const isEditing = Boolean(initialData);

  const [form, setForm] = useState({
    subject: initialData?.subject || "",
    description: initialData?.description || "",
    type: initialData?.type || "call",
    outcome: initialData?.outcome || "",
    activityDate: initialData?.activityDate
      ? new Date(initialData.activityDate).toISOString().slice(0, 16)
      : new Date().toISOString().slice(0, 16),
    relatedTo: initialData?.relatedTo || "lead",
    relatedId: getId(initialData?.relatedId),
  });

  const [error, setError] = useState("");

  const relatedOptions = options[form.relatedTo] || [];

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "relatedTo" ? { relatedId: "" } : {}),
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!isEditing && !form.relatedId) {
      setError("Please select a related CRM record.");
      return;
    }

    const payload = {
      subject: form.subject.trim(),
      description: form.description.trim(),
      type: form.type,
      outcome: form.outcome.trim(),
      activityDate: new Date(form.activityDate).toISOString(),
    };

    if (!isEditing) {
      payload.relatedTo = form.relatedTo;
      payload.relatedId = form.relatedId;
    }

    try {
      await onSubmit(payload);
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || "Something went wrong.",
      );
    }
  };

  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
      <h2 className="mb-5 text-xl font-semibold text-white">
        {isEditing ? "Edit Activity" : "Create Activity"}
      </h2>

      {error && (
        <div className="mb-4 rounded-lg border border-red-800 bg-red-950/40 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="mb-2 block text-sm text-gray-300">Subject *</label>
          <input
            name="subject"
            value={form.subject}
            onChange={handleChange}
            required
            minLength={2}
            maxLength={150}
            placeholder="Enter activity subject"
            className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white outline-none focus:border-blue-500"
          />
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Activity Type *
            </label>
            <select
              name="type"
              value={form.type}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white"
            >
              {activityTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Activity Date *
            </label>
            <input
              type="datetime-local"
              name="activityDate"
              value={form.activityDate}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white"
            />
          </div>
        </div>

        {!isEditing && (
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Related Record Type *
              </label>
              <select
                name="relatedTo"
                value={form.relatedTo}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white"
              >
                {relatedTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Select Related Record *
              </label>
              <select
                name="relatedId"
                value={form.relatedId}
                onChange={handleChange}
                required
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white"
              >
                <option value="">Select a record</option>

                {relatedOptions.map((item) => {
                  const label =
                    form.relatedTo === "lead" || form.relatedTo === "contact"
                      ? `${item.firstName || ""} ${item.lastName || ""}`.trim()
                      : item.name || item.title || "Unnamed record";

                  return (
                    <option key={getId(item)} value={getId(item)}>
                      {label}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
        )}

        {isEditing && (
          <p className="text-sm text-gray-500">
            Related CRM record cannot be changed after activity creation.
          </p>
        )}

        <div>
          <label className="mb-2 block text-sm text-gray-300">
            Description
          </label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={3}
            maxLength={1000}
            placeholder="Add activity details..."
            className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm text-gray-300">Outcome</label>
          <textarea
            name="outcome"
            value={form.outcome}
            onChange={handleChange}
            rows={2}
            maxLength={500}
            placeholder="What was the outcome?"
            className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {saving
              ? "Saving..."
              : isEditing
                ? "Update Activity"
                : "Create Activity"}
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-gray-700 px-5 py-3 text-gray-300 hover:bg-gray-800"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

function DeleteConfirmationModal({ open, onCancel, onConfirm, deleting }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !deleting) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-activity-title"
        className="w-full max-w-md rounded-2xl border border-gray-700 bg-gray-900 p-6 shadow-2xl"
      >
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-red-400">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-6 w-6"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v4m0 4h.01M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3l-7.5-13.1a2 2 0 0 0-3.4 0Z"
            />
          </svg>
        </div>

        <h2
          id="delete-activity-title"
          className="text-xl font-semibold text-white"
        >
          Delete activity?
        </h2>
        <p className="mt-2 text-sm leading-6 text-gray-400">
          Are you sure you want to delete this activity? This action cannot be
          undone.
        </p>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="rounded-lg border border-gray-700 px-4 py-2.5 text-sm font-medium text-gray-300 transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {deleting ? "Deleting..." : "Delete Activity"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ActivitiesPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useAuth();

  const role = user?.role;
  const isAdmin = role === "admin";
  const isManager = role === "manager";
  const canManage = isAdmin || isManager;

  const [activities, setActivities] = useState([]);
  const [activity, setActivity] = useState(null);
  const [options, setOptions] = useState({
    lead: [],
    contact: [],
    account: [],
    deal: [],
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [activityToDelete, setActivityToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadActivities = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getActivities();
      setActivities(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load activities.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadOptions = useCallback(async () => {
    const requests = await Promise.allSettled([
      getLeads(),
      getContacts(),
      getAccounts(),
      getDeals(),
    ]);

    const getList = (result, key) => {
      if (result.status !== "fulfilled") return [];

      const data = result.value;

      if (Array.isArray(data)) return data;
      if (Array.isArray(data?.[key])) return data[key];

      return [];
    };

    setOptions({
      lead: getList(requests[0], "leads"),
      contact: getList(requests[1], "contacts"),
      account: getList(requests[2], "accounts"),
      deal: getList(requests[3], "deals"),
    });
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadActivities();
    loadOptions();
  }, [loadActivities, loadOptions]);

  const loadDetail = useCallback(async () => {
    if (!id) return;

    setLoading(true);
    setError("");

    try {
      const data = await getActivityById(id);
      setActivity(data);
    } catch (err) {
      setActivity(null);
      setError(err.response?.data?.message || "Failed to load activity.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (id) loadDetail();
  }, [id, loadDetail]);

  const filteredActivities = useMemo(() => {
    return activities.filter((item) => {
      const matchesType = typeFilter === "all" || item.type === typeFilter;

      const text = [
        item.subject,
        item.description,
        item.outcome,
        item.performedBy?.name,
      ]
        .join(" ")
        .toLowerCase();

      return matchesType && text.includes(search.toLowerCase());
    });
  }, [activities, search, typeFilter]);

  const handleCreate = async (payload) => {
    setSaving(true);

    try {
      await createActivity(payload);
      setShowForm(false);
      setSuccess("Activity created successfully.");
      await loadActivities();
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (payload) => {
    if (!editing) return;

    setSaving(true);

    try {
      await updateActivity(editing._id, payload);
      setEditing(null);
      setShowForm(false);
      setSuccess("Activity updated successfully.");
      await loadActivities();

      if (id) await loadDetail();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (activityId) => {
    setActivityToDelete(activityId);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!activityToDelete) return;

    try {
      setIsDeleting(true);

      await deleteActivity(activityToDelete);

      setSuccess("Activity deleted successfully.");
      setShowDeleteModal(false);
      setActivityToDelete(null);

      if (id) {
        navigate("/activities");
      } else {
        await loadActivities();
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete activity.");
    } finally {
      setIsDeleting(false);
    }
  };

  const openEdit = (item) => {
    setEditing(item);
    setShowForm(true);
    setSuccess("");
  };

  const openCreate = () => {
    setEditing(null);
    setShowForm(true);
    setSuccess("");
  };

  const getPerformerName = (item) => item?.performedBy?.name || "Unknown user";

  const getTypeLabel = (type) =>
    activityTypes.find((item) => item.value === type)?.label || type;

  if (loading) {
    return <div className="p-8 text-gray-400">Loading activities...</div>;
  }

  if (id) {
    if (!activity) {
      return (
        <div className="space-y-5 p-6">
          <p className="text-red-400">{error || "Activity not found."}</p>
          <button
            onClick={() => navigate("/activities")}
            className="rounded-lg border border-gray-700 px-4 py-2 text-gray-300"
          >
            Back to Activities
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-6 p-6">
        {success && (
          <div className="rounded-lg border border-green-800 bg-green-950/50 p-4 text-green-300">
            {success}
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-800 bg-red-950/50 p-4 text-red-300">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => navigate("/activities")}
            className="rounded-lg border border-gray-700 px-4 py-3 text-gray-300 hover:bg-gray-800"
          >
            ← Back to Activities
          </button>

          {canManage && (
            <div className="flex gap-3">
              <button
                onClick={() => openEdit(activity)}
                className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-500"
              >
                Edit Activity
              </button>

              <button
                onClick={() => handleDelete(activity._id)}
                className="rounded-lg border border-red-800 px-5 py-3 text-red-300 hover:bg-red-950/40"
              >
                Delete Activity
              </button>
            </div>
          )}
        </div>

        {showForm && (
          <ActivityForm
            initialData={editing}
            options={options}
            onSubmit={handleUpdate}
            onCancel={() => {
              setShowForm(false);
              setEditing(null);
            }}
            saving={saving}
          />
        )}

        <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
          <p className="mb-3 text-sm text-gray-500">Activity Details</p>

          <h1 className="text-2xl font-semibold text-white">
            {activity.subject}
          </h1>

          <p className="mt-2 text-gray-400">
            {activity.description || "No description provided."}
          </p>

          <div className="mt-6 grid gap-6 border-t border-gray-800 pt-6 md:grid-cols-3">
            <div>
              <p className="text-sm text-gray-500">Activity Type</p>
              <p className="mt-1 text-white">{getTypeLabel(activity.type)}</p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Activity Date</p>
              <p className="mt-1 text-white">
                {formatDate(activity.activityDate)}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Performed By</p>
              <p className="mt-1 text-white">{getPerformerName(activity)}</p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Related Record</p>
              <p className="mt-1 text-white">
                {relatedTypes.find((item) => item.value === activity.relatedTo)
                  ?.label || activity.relatedTo}
                {" — "}
                {getRelatedName(activity, options)}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Created</p>
              <p className="mt-1 text-white">
                {formatDate(activity.createdAt)}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Last Updated</p>
              <p className="mt-1 text-white">
                {formatDate(activity.updatedAt)}
              </p>
            </div>
          </div>

          <div className="mt-6 border-t border-gray-800 pt-6">
            <p className="text-sm text-gray-500">Outcome</p>
            <p className="mt-2 whitespace-pre-wrap text-gray-200">
              {activity.outcome || "No outcome recorded."}
            </p>
          </div>
        </div>

        <DeleteConfirmationModal
          open={showDeleteModal}
          onCancel={() => {
            setShowDeleteModal(false);
            setActivityToDelete(null);
          }}
          onConfirm={confirmDelete}
          deleting={isDeleting}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {success && (
        <div className="rounded-lg border border-green-800 bg-green-950/50 p-4 text-green-300">
          {success}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-800 bg-red-950/50 p-4 text-red-300">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">Activities</h1>
          <p className="mt-1 text-sm text-gray-400">
            Track calls, meetings, emails and customer interactions.
          </p>
        </div>

        <button
          onClick={openCreate}
          className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-500"
        >
          + Create Activity
        </button>
      </div>

      {showForm && (
        <ActivityForm
          initialData={editing}
          options={options}
          onSubmit={editing ? handleUpdate : handleCreate}
          onCancel={() => {
            setShowForm(false);
            setEditing(null);
          }}
          saving={saving}
        />
      )}

      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
          <p className="text-sm text-gray-400">Total Activities</p>
          <p className="mt-3 text-2xl font-semibold text-white">
            {activities.length}
          </p>
        </div>

        {activityTypes.slice(0, 3).map((type) => (
          <div
            key={type.value}
            className="rounded-xl border border-gray-800 bg-gray-900 p-5"
          >
            <p className="text-sm text-gray-400">{type.label} Activities</p>
            <p className="mt-3 text-2xl font-semibold text-white">
              {activities.filter((item) => item.type === type.value).length}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search activities..."
          className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white outline-none focus:border-blue-500"
        />

        <select
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value)}
          className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white"
        >
          <option value="all">All activity types</option>
          {activityTypes.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-800 bg-gray-900">
        <table className="w-full min-w-225 text-left">
          <thead className="bg-gray-950 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-5 py-4">Subject</th>
              <th className="px-5 py-4">Type</th>
              <th className="px-5 py-4">Date</th>
              <th className="px-5 py-4">Related Record</th>
              <th className="px-5 py-4">Performed By</th>
              <th className="px-5 py-4">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-800">
            {filteredActivities.map((item) => (
              <tr key={item._id} className="hover:bg-gray-800/50">
                <td className="px-5 py-4">
                  <p className="font-medium text-white">{item.subject}</p>
                  <p className="mt-1 max-w-xs truncate text-sm text-gray-500">
                    {item.description || "No description"}
                  </p>
                </td>

                <td className="px-5 py-4 text-gray-300">
                  {getTypeLabel(item.type)}
                </td>

                <td className="px-5 py-4 text-gray-300">
                  {formatDate(item.activityDate)}
                </td>

                <td className="px-5 py-4 text-gray-300">
                  <span className="capitalize">{item.relatedTo}</span>
                  <p className="mt-1 max-w-45 truncate text-sm text-gray-500">
                    {getRelatedName(item, options)}
                  </p>
                </td>

                <td className="px-5 py-4 text-gray-300">
                  {getPerformerName(item)}
                </td>

                <td className="px-5 py-4">
                  <div className="flex gap-3 text-sm">
                    <button
                      onClick={() => navigate(`/activities/${item._id}`)}
                      className="font-medium text-blue-400 hover:text-blue-300"
                    >
                      View
                    </button>

                    {canManage && (
                      <>
                        <button
                          onClick={() => openEdit(item)}
                          className="font-medium text-gray-300 hover:text-white"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => handleDelete(item._id)}
                          className="font-medium text-red-400 hover:text-red-300"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}

            {filteredActivities.length === 0 && (
              <tr>
                <td
                  colSpan="6"
                  className="px-5 py-12 text-center text-gray-500"
                >
                  No activities found.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="border-t border-gray-800 px-5 py-4 text-sm text-gray-500">
          {filteredActivities.length} activities
        </div>
      </div>

      <DeleteConfirmationModal
        open={showDeleteModal}
        onCancel={() => {
          setShowDeleteModal(false);
          setActivityToDelete(null);
        }}
        onConfirm={confirmDelete}
        deleting={isDeleting}
      />
    </div>
  );
}

export default ActivitiesPage;
