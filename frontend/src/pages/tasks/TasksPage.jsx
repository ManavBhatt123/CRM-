import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

import {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
} from "../../services/task.service";

import { getAllUsers, getTeamMembers } from "../../services/user.service";
import { getLeads } from "../../services/lead.service";
import { getAccounts } from "../../services/account.service";
import { getContacts } from "../../services/contact.service";
import { getDeals } from "../../services/deal.service";

const inputClass =
  "w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-sm text-white outline-none focus:border-blue-500";

const taskTypes = [
  { value: "call", label: "Call" },
  { value: "meeting", label: "Meeting" },
  { value: "email", label: "Email" },
  { value: "follow_up", label: "Follow-up" },
  { value: "other", label: "Other" },
];

const taskStatuses = [
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const taskPriorities = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

const relatedTypes = [
  { value: "lead", label: "Lead" },
  { value: "contact", label: "Contact" },
  { value: "account", label: "Account" },
  { value: "deal", label: "Deal" },
];

const getId = (value) => {
  if (!value) return "";
  return typeof value === "object" ? value._id || value.id || "" : value;
};

const getName = (user) => user?.name || user?.email || "Unknown user";

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const toDateTimeLocal = (value) => {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);

  return localDate.toISOString().slice(0, 16);
};

const toISODateTime = (value) => {
  if (!value) return "";

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
};

const getErrorMessage = (error) => {
  const errors = error?.response?.data?.errors;

  if (Array.isArray(errors) && errors.length) {
    return errors.map((item) => item.message).join(", ");
  }

  return (
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
};

const getStatusStyle = (status) => {
  const styles = {
    pending: "bg-yellow-500/10 text-yellow-400",
    in_progress: "bg-blue-500/10 text-blue-400",
    completed: "bg-green-500/10 text-green-400",
    cancelled: "bg-gray-500/10 text-gray-400",
  };

  return styles[status] || styles.pending;
};

const getPriorityStyle = (priority) => {
  const styles = {
    low: "bg-gray-500/10 text-gray-300",
    medium: "bg-yellow-500/10 text-yellow-400",
    high: "bg-red-500/10 text-red-400",
  };

  return styles[priority] || styles.medium;
};

const emptyForm = {
  title: "",
  description: "",
  type: "other",
  status: "pending",
  priority: "medium",
  dueDate: "",
  assignedTo: "",
  relatedTo: "",
  relatedId: "",
};

function TasksPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const role = user?.role;
  const isAdmin = role === "admin";
  const isManager = role === "manager";
  const isEmployee = role === "employee";

  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalTasks: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(1);

  const [selectedTask, setSelectedTask] = useState(null);
  const [users, setUsers] = useState([]);
  const [leads, setLeads] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [deals, setDeals] = useState([]);

  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getTasks({
        page,
        limit: 10,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        type: typeFilter || undefined,
        sortBy: "dueDate",
        order: "asc",
      });

      setTasks(result?.tasks || []);
      setPagination(
        result?.pagination || {
          currentPage: 1,
          totalPages: 1,
          totalTasks: 0,
          hasNextPage: false,
          hasPrevPage: false,
        },
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, priorityFilter, typeFilter]);

  const loadOptions = useCallback(async () => {
    try {
      const requests = [
        isAdmin ? getAllUsers() : getTeamMembers(),
        getLeads({ limit: 100 }),
        getAccounts({ limit: 100 }),
        getContacts({ limit: 100 }),
        getDeals({ limit: 100 }),
      ];

      const results = await Promise.allSettled(requests);

      const usersResult = results[0];
      const leadsResult = results[1];
      const accountsResult = results[2];
      const contactsResult = results[3];
      const dealsResult = results[4];

      if (usersResult.status === "fulfilled") {
        const value = usersResult.value;
        const list = Array.isArray(value)
          ? value
          : value?.users || value?.teamMembers || [];

        const activeUsers = list.filter((item) => item.isActive !== false);

        const currentUser = user
          ? {
              _id: user._id || user.id,
              name: user.name,
              email: user.email,
              isActive: true,
            }
          : null;

        const combined = [...activeUsers];

        if (
          currentUser &&
          !combined.some((item) => getId(item) === getId(currentUser))
        ) {
          combined.push(currentUser);
        }

        setUsers(combined);
      }

      if (leadsResult.status === "fulfilled") {
        const value = leadsResult.value;
        setLeads(Array.isArray(value) ? value : value?.leads || []);
      }

      if (accountsResult.status === "fulfilled") {
        const value = accountsResult.value;
        setAccounts(Array.isArray(value) ? value : value?.accounts || []);
      }

      if (contactsResult.status === "fulfilled") {
        const value = contactsResult.value;
        setContacts(Array.isArray(value) ? value : value?.contacts || []);
      }

      if (dealsResult.status === "fulfilled") {
        const value = dealsResult.value;
        setDeals(Array.isArray(value) ? value : value?.deals || []);
      }
    } catch (err) {
      console.error("Unable to load task form options:", err);
    }
  }, [isAdmin, user]);

  const loadTaskDetails = useCallback(async () => {
    if (!id) return;

    try {
      setDetailLoading(true);
      setError("");

      const task = await getTaskById(id);
      setSelectedTask(task);
    } catch (err) {
      setError(getErrorMessage(err));
      setSelectedTask(null);
    } finally {
      setDetailLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!id) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadTasks();
    }
  }, [id, loadTasks]);

  useEffect(() => {
    if (id) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadTaskDetails();
    }
  }, [id, loadTaskDetails]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadOptions();
  }, [loadOptions]);

  const relatedOptions = useMemo(() => {
    const lists = {
      lead: leads,
      contact: contacts,
      account: accounts,
      deal: deals,
    };

    return lists[form.relatedTo] || [];
  }, [form.relatedTo, leads, contacts, accounts, deals]);

  const relatedLabel = (item, type) => {
    if (type === "lead") {
      return (
        item.name ||
        [item.firstName, item.lastName].filter(Boolean).join(" ") ||
        item.email ||
        "Unnamed lead"
      );
    }

    if (type === "contact") {
      return (
        [item.firstName, item.lastName].filter(Boolean).join(" ") ||
        item.name ||
        item.email ||
        "Unnamed contact"
      );
    }

    return item.name || item.title || "Unnamed record";
  };

  const relatedRecordName = (task) => {
    if (!task?.relatedTo || !task?.relatedId) return "Not linked";

    const lists = {
      lead: leads,
      contact: contacts,
      account: accounts,
      deal: deals,
    };

    const list = lists[task.relatedTo] || [];
    const record = list.find((item) => getId(item) === getId(task.relatedId));

    if (record) {
      return relatedLabel(record, task.relatedTo);
    }

    return `${task.relatedTo} record`;
  };

  const openCreateModal = () => {
    setEditingTask(null);
    setForm({
      ...emptyForm,
      assignedTo: user?._id || user?.id || "",
    });
    setError("");
    setShowModal(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setForm({
      title: task.title || "",
      description: task.description || "",
      type: task.type || "other",
      status: task.status || "pending",
      priority: task.priority || "medium",
      dueDate: toDateTimeLocal(task.dueDate),
      assignedTo: getId(task.assignedTo),
      relatedTo: task.relatedTo || "",
      relatedId: getId(task.relatedId),
    });
    setError("");
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;
    setShowModal(false);
    setEditingTask(null);
    setForm(emptyForm);
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => {
      if (name === "relatedTo") {
        return {
          ...previous,
          relatedTo: value,
          relatedId: "",
        };
      }

      return {
        ...previous,
        [name]: value,
      };
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (!form.dueDate) {
        setError("Please select a due date.");
        return;
      }

      const dueDate = toISODateTime(form.dueDate);

      if (!dueDate) {
        setError("Please enter a valid due date.");
        return;
      }

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        type: form.type,
        status: form.status,
        priority: form.priority,
        dueDate,
      };

      if (form.assignedTo) {
        payload.assignedTo = form.assignedTo;
      }

      if (form.relatedTo && form.relatedId) {
        payload.relatedTo = form.relatedTo;
        payload.relatedId = form.relatedId;
      } else {
        payload.relatedTo = null;
        payload.relatedId = null;
      }

      if (editingTask) {
        await updateTask(editingTask._id, payload);
        setSuccess("Task updated successfully.");
      } else {
        await createTask(payload);
        setSuccess("Task created successfully.");
      }

      closeModal();

      if (id) {
        await loadTaskDetails();
      } else {
        await loadTasks();
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (task, newStatus) => {
    try {
      setError("");
      setSuccess("");

      // Send only status. Employees are not allowed to update other fields.
      await updateTask(task._id, { status: newStatus });

      setSuccess("Task status updated successfully.");

      if (id) {
        await loadTaskDetails();
      } else {
        await loadTasks();
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (task) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${task.title}"?`,
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await deleteTask(task._id);

      setSuccess("Task deleted successfully.");

      if (id) {
        navigate("/tasks");
      } else {
        await loadTasks();
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const canEditTask = () => {
    return isAdmin || isManager;
  };

  const canDeleteTask = () => isAdmin || isManager;

  const getTaskTypeLabel = (type) =>
    taskTypes.find((item) => item.value === type)?.label || type;

  const getTaskStatusLabel = (status) =>
    taskStatuses.find((item) => item.value === status)?.label || status;

  const getTaskPriorityLabel = (priority) =>
    taskPriorities.find((item) => item.value === priority)?.label || priority;

  const taskStats = useMemo(() => {
    return {
      total: pagination.totalTasks || 0,
      pending: tasks.filter((task) => task.status === "pending").length,
      inProgress: tasks.filter((task) => task.status === "in_progress").length,
      completed: tasks.filter((task) => task.status === "completed").length,
    };
  }, [tasks, pagination.totalTasks]);

  if (id) {
    if (detailLoading) {
      return (
        <div className="p-8 text-center text-gray-400">
          Loading task details...
        </div>
      );
    }

    if (!selectedTask) {
      return (
        <div className="space-y-5 p-6">
          {error && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
              {error}
            </div>
          )}

          <button
            onClick={() => navigate("/tasks")}
            className="rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-300 hover:bg-gray-800"
          >
            ← Back to Tasks
          </button>

          <p className="text-gray-400">Task not found or access denied.</p>
        </div>
      );
    }

    const task = selectedTask;
    const employeeCanUpdateStatus =
      isEmployee && getId(task.assignedTo) === String(user?._id || user?.id);

    return (
      <div className="space-y-6 p-6">
        {success && (
          <div className="rounded-lg border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-300">
            {success}
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => navigate("/tasks")}
            className="rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-300 hover:bg-gray-800"
          >
            ← Back to Tasks
          </button>

          <div className="flex flex-wrap gap-2">
            {canEditTask(task) && (
              <button
                onClick={() => openEditModal(task)}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
              >
                Edit Task
              </button>
            )}

            {canDeleteTask() && (
              <button
                onClick={() => handleDelete(task)}
                className="rounded-lg border border-red-500/40 px-5 py-2.5 text-sm font-medium text-red-300 hover:bg-red-500/10"
              >
                Delete Task
              </button>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="mb-2 text-sm text-gray-500">Task Details</p>
              <h1 className="text-2xl font-semibold text-white">
                {task.title}
              </h1>
              <p className="mt-2 max-w-3xl whitespace-pre-wrap text-sm text-gray-400">
                {task.description || "No description provided."}
              </p>
            </div>

            <span
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusStyle(task.status)}`}
            >
              {getTaskStatusLabel(task.status)}
            </span>
          </div>

          {employeeCanUpdateStatus && (
            <div className="mb-6 max-w-sm">
              <label className="mb-2 block text-sm text-gray-400">
                Update task status
              </label>
              <select
                value={task.status}
                onChange={(event) =>
                  handleStatusChange(task, event.target.value)
                }
                className={inputClass}
              >
                {taskStatuses.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid gap-6 border-t border-gray-800 pt-6 md:grid-cols-2 xl:grid-cols-3">
            <DetailItem label="Task Type" value={getTaskTypeLabel(task.type)} />
            <DetailItem
              label="Priority"
              value={getTaskPriorityLabel(task.priority)}
            />
            <DetailItem label="Due Date" value={formatDate(task.dueDate)} />
            <DetailItem label="Assigned To" value={getName(task.assignedTo)} />
            <DetailItem label="Created By" value={getName(task.createdBy)} />
            <DetailItem
              label="Related Record"
              value={relatedRecordName(task)}
            />
            <DetailItem label="Created" value={formatDate(task.createdAt)} />
            <DetailItem
              label="Last Updated"
              value={formatDate(task.updatedAt)}
            />
          </div>
        </div>

        {showModal && (
          <TaskModal
            title="Edit Task"
            form={form}
            users={users}
            relatedOptions={relatedOptions}
            relatedTypes={relatedTypes}
            taskTypes={taskTypes}
            taskStatuses={taskStatuses}
            taskPriorities={taskPriorities}
            relatedLabel={relatedLabel}
            isAdmin={isAdmin}
            isEmployee={isEmployee}
            saving={saving}
            error={error}
            onChange={handleFormChange}
            onSubmit={handleSubmit}
            onClose={closeModal}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {success && (
        <div className="rounded-lg border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-300">
          {success}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">Tasks</h1>
          <p className="mt-1 text-sm text-gray-400">
            Organize activities, deadlines, and team responsibilities.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
        >
          + Create Task
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Tasks" value={taskStats.total} />
        <StatCard label="Pending on this page" value={taskStats.pending} />
        <StatCard
          label="In Progress on this page"
          value={taskStats.inProgress}
        />
        <StatCard label="Completed on this page" value={taskStats.completed} />
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <input
          type="text"
          placeholder="Search tasks..."
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          className={inputClass}
        />

        <select
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value);
            setPage(1);
          }}
          className={inputClass}
        >
          <option value="">All statuses</option>
          {taskStatuses.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(event) => {
            setPriorityFilter(event.target.value);
            setPage(1);
          }}
          className={inputClass}
        >
          <option value="">All priorities</option>
          {taskPriorities.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(event) => {
            setTypeFilter(event.target.value);
            setPage(1);
          }}
          className={inputClass}
        >
          <option value="">All task types</option>
          {taskTypes.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-800 bg-gray-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-250 text-left text-sm">
            <thead className="bg-gray-950/70 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-4">Task</th>
                <th className="px-5 py-4">Type</th>
                <th className="px-5 py-4">Due Date</th>
                <th className="px-5 py-4">Priority</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Assigned To</th>
                <th className="px-5 py-4">Created By</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-800">
              {loading ? (
                <tr>
                  <td
                    colSpan="8"
                    className="px-5 py-12 text-center text-gray-400"
                  >
                    Loading tasks...
                  </td>
                </tr>
              ) : tasks.length === 0 ? (
                <tr>
                  <td
                    colSpan="8"
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    No tasks found. Create your first task to get started.
                  </td>
                </tr>
              ) : (
                tasks.map((task) => (
                  <tr
                    key={task._id}
                    className="transition hover:bg-gray-800/40"
                  >
                    <td className="max-w-xs px-5 py-4">
                      <button
                        onClick={() => navigate(`/tasks/${task._id}`)}
                        className="text-left font-semibold text-white hover:text-blue-400"
                      >
                        {task.title}
                      </button>
                      <p className="mt-1 truncate text-xs text-gray-500">
                        {task.description || "No description"}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-gray-300">
                      {getTaskTypeLabel(task.type)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-gray-300">
                      {formatDate(task.dueDate)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${getPriorityStyle(task.priority)}`}
                      >
                        {getTaskPriorityLabel(task.priority)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(task.status)}`}
                      >
                        {getTaskStatusLabel(task.status)}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-gray-300">
                      {getName(task.assignedTo)}
                    </td>

                    <td className="px-5 py-4 text-gray-300">
                      {getName(task.createdBy)}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => navigate(`/tasks/${task._id}`)}
                          className="text-xs font-medium text-blue-400 hover:text-blue-300"
                        >
                          View
                        </button>

                        {canEditTask(task) && (
                          <button
                            onClick={() => openEditModal(task)}
                            className="text-xs font-medium text-gray-300 hover:text-white"
                          >
                            Edit
                          </button>
                        )}

                        {canDeleteTask() && (
                          <button
                            onClick={() => handleDelete(task)}
                            className="text-xs font-medium text-red-400 hover:text-red-300"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-800 px-5 py-4 text-sm text-gray-500">
          <span>{pagination.totalTasks || 0} total tasks</span>

          <div className="flex items-center gap-4">
            <button
              disabled={!pagination.hasPrevPage || loading}
              onClick={() => setPage((previous) => Math.max(1, previous - 1))}
              className="rounded-lg border border-gray-700 px-4 py-2 text-gray-300 hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <span>
              Page {pagination.currentPage || 1} of {pagination.totalPages || 1}
            </span>

            <button
              disabled={!pagination.hasNextPage || loading}
              onClick={() => setPage((previous) => previous + 1)}
              className="rounded-lg border border-gray-700 px-4 py-2 text-gray-300 hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {showModal && (
        <TaskModal
          title="Create Task"
          form={form}
          users={users}
          relatedOptions={relatedOptions}
          relatedTypes={relatedTypes}
          taskTypes={taskTypes}
          taskStatuses={taskStatuses}
          taskPriorities={taskPriorities}
          relatedLabel={relatedLabel}
          isAdmin={isAdmin}
          isEmployee={isEmployee}
          saving={saving}
          error={error}
          onChange={handleFormChange}
          onSubmit={handleSubmit}
          onClose={closeModal}
        />
      )}
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
      <p className="text-sm text-gray-400">{label}</p>
      <p className="mt-3 text-2xl font-semibold text-white">{value}</p>
    </div>
  );
}

function DetailItem({ label, value }) {
  return (
    <div>
      <p className="mb-1 text-xs font-medium uppercase text-gray-500">
        {label}
      </p>
      <p className="text-sm text-gray-200">{value || "—"}</p>
    </div>
  );
}

function TaskModal({
  title,
  form,
  users,
  relatedOptions,
  relatedTypes,
  taskTypes,
  taskStatuses,
  taskPriorities,
  relatedLabel,
  isAdmin,
  isEmployee,
  saving,
  error,
  onChange,
  onSubmit,
  onClose,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
      <div className="my-8 w-full max-w-3xl rounded-xl border border-gray-800 bg-gray-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-800 px-6 py-5">
          <h2 className="text-lg font-semibold text-white">{title}</h2>

          <button
            onClick={onClose}
            disabled={saving}
            className="text-xl text-gray-400 hover:text-white disabled:opacity-40"
          >
            ×
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-5 p-6">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Task Title <span className="text-red-400">*</span>
            </label>
            <input
              name="title"
              value={form.title}
              onChange={onChange}
              required
              minLength={2}
              maxLength={150}
              placeholder="Enter task title"
              className={inputClass}
            />
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Task Type
              </label>
              <select
                name="type"
                value={form.type}
                onChange={onChange}
                className={inputClass}
              >
                {taskTypes.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Priority
              </label>
              <select
                name="priority"
                value={form.priority}
                onChange={onChange}
                className={inputClass}
              >
                {taskPriorities.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Status
              </label>
              <select
                name="status"
                value={form.status}
                onChange={onChange}
                className={inputClass}
              >
                {taskStatuses.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Due Date <span className="text-red-400">*</span>
              </label>
              <input
                type="datetime-local"
                name="dueDate"
                value={form.dueDate}
                onChange={onChange}
                required
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Assign To
            </label>
            <select
              name="assignedTo"
              value={form.assignedTo}
              onChange={onChange}
              disabled={isEmployee}
              className={`${inputClass} disabled:cursor-not-allowed disabled:opacity-60`}
            >
              {!form.assignedTo && <option value="">Unassigned</option>}

              {users.map((item) => (
                <option key={getId(item)} value={getId(item)}>
                  {getName(item)}
                  {item.role ? ` (${item.role})` : ""}
                </option>
              ))}
            </select>

            {isEmployee && (
              <p className="mt-1 text-xs text-gray-500">
                Employee tasks are automatically assigned to you.
              </p>
            )}

            {!isAdmin && !isEmployee && (
              <p className="mt-1 text-xs text-gray-500">
                Managers can assign tasks to themselves or their team.
              </p>
            )}
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Related Record Type
              </label>
              <select
                name="relatedTo"
                value={form.relatedTo}
                onChange={onChange}
                className={inputClass}
              >
                <option value="">No related record</option>
                {relatedTypes.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Related Record
              </label>
              <select
                name="relatedId"
                value={form.relatedId}
                onChange={onChange}
                disabled={!form.relatedTo}
                className={`${inputClass} disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <option value="">No record selected</option>
                {relatedOptions.map((item) => (
                  <option key={getId(item)} value={getId(item)}>
                    {relatedLabel(item, form.relatedTo)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Description
            </label>
            <textarea
              name="description"
              value={form.description}
              onChange={onChange}
              rows={4}
              maxLength={1000}
              placeholder="Add details about this task..."
              className={inputClass}
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-gray-800 pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-gray-700 px-5 py-2.5 text-sm text-gray-300 hover:bg-gray-800 disabled:opacity-40"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : title === "Create Task"
                  ? "Create Task"
                  : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default TasksPage;
