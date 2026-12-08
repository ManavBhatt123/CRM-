import mongoose from "mongoose";
import Task from "./task.model.js";
import User from "../../models/user.model.js";
import ApiError from "../../utils/ApiError.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Get active employees reporting to a manager
const getManagerTeamIds = async (managerId) => {
  const teamMembers = await User.find({
    manager: managerId,
    role: "employee",
    isActive: true,
  }).select("_id");

  return teamMembers.map((member) => member._id);
};

// Validate task assignment
const validateTaskAssignee = async (assignedTo, user) => {
  if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
    throw new ApiError(400, "Invalid assignedTo ID");
  }

  const assignee = await User.findById(assignedTo);

  if (!assignee || !assignee.isActive) {
    throw new ApiError(400, "Invalid or inactive task assignee");
  }

  if (user.role === "employee") {
    if (String(assignee._id) !== String(user._id)) {
      throw new ApiError(403, "Employees can only assign tasks to themselves");
    }
  }

  if (user.role === "manager") {
    const isSelf = String(assignee._id) === String(user._id);
    const isTeamMember =
      assignee.role === "employee" &&
      String(assignee.manager) === String(user._id);

    if (!isSelf && !isTeamMember) {
      throw new ApiError(
        403,
        "You can only assign tasks to yourself or your team",
      );
    }
  }

  return assignee._id;
};

// Create Task
export const createTask = async (taskData, user) => {
  const data = { ...taskData };

  if (user.role === "employee") {
    if (data.assignedTo && String(data.assignedTo) !== String(user._id)) {
      throw new ApiError(403, "Employees can only assign tasks to themselves");
    }

    data.assignedTo = user._id;
  } else if (data.assignedTo) {
    data.assignedTo = await validateTaskAssignee(data.assignedTo, user);
  }

  return await Task.create({
    ...data,
    createdBy: user._id,
  });
};

// Get All Tasks
export const getAllTasks = async (user, query = {}) => {
  const conditions = [];

  if (user.role === "employee") {
    conditions.push({
      $or: [{ assignedTo: user._id }, { createdBy: user._id }],
    });
  } else if (user.role === "manager") {
    const teamIds = await getManagerTeamIds(user._id);

    conditions.push({
      $or: [
        { assignedTo: { $in: [...teamIds, user._id] } },
        { createdBy: user._id },
      ],
    });
  } else if (user.role !== "admin") {
    throw new ApiError(403, "You do not have permission to access tasks");
  }

  // Search
  if (query.search?.trim()) {
    const searchRegex = new RegExp(escapeRegex(query.search.trim()), "i");

    conditions.push({
      $or: [{ title: searchRegex }, { description: searchRegex }],
    });
  }

  // Filters
  if (query.status) {
    conditions.push({ status: query.status });
  }

  if (query.priority) {
    conditions.push({ priority: query.priority });
  }

  if (query.type) {
    conditions.push({ type: query.type });
  }

  if (query.assignedTo) {
    if (!mongoose.Types.ObjectId.isValid(query.assignedTo)) {
      throw new ApiError(400, "Invalid assignedTo ID");
    }

    conditions.push({
      assignedTo: new mongoose.Types.ObjectId(query.assignedTo),
    });
  }

  const filter = conditions.length ? { $and: conditions } : {};

  // Pagination
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  // Sorting
  const allowedSortFields = ["createdAt", "dueDate", "title", "priority"];

  const sortBy = allowedSortFields.includes(query.sortBy)
    ? query.sortBy
    : "dueDate";

  const sortOrder = query.order === "asc" ? 1 : -1;
  const sort = { [sortBy]: sortOrder };

  const [tasks, totalTasks] = await Promise.all([
    Task.find(filter)
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email")
      .sort(sort)
      .skip(skip)
      .limit(limit),

    Task.countDocuments(filter),
  ]);

  return {
    tasks,
    pagination: {
      currentPage: page,
      limit,
      totalTasks,
      totalPages: Math.ceil(totalTasks / limit),
      hasNextPage: page * limit < totalTasks,
      hasPrevPage: page > 1,
    },
  };
};

// Get Task By ID
export const getTaskById = async (taskId, user) => {
  const task = await Task.findById(taskId);

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  if (user.role === "employee") {
    const isAssigned = String(task.assignedTo) === String(user._id);

    const isCreator = String(task.createdBy) === String(user._id);

    if (!isAssigned && !isCreator) {
      throw new ApiError(403, "You cannot access this task");
    }
  } else if (user.role === "manager") {
    const teamIds = await getManagerTeamIds(user._id);
    const allowedIds = [String(user._id), ...teamIds.map(String)];

    const isAssignedToTeam =
      task.assignedTo && allowedIds.includes(String(task.assignedTo));

    const isCreatedByManager = String(task.createdBy) === String(user._id);

    if (!isAssignedToTeam && !isCreatedByManager) {
      throw new ApiError(403, "You cannot access this task");
    }
  } else if (user.role !== "admin") {
    throw new ApiError(403, "You do not have permission to access tasks");
  }

  return await task.populate([
    { path: "assignedTo", select: "name email" },
    { path: "createdBy", select: "name email" },
  ]);
};

// Update Task
export const updateTask = async (taskId, updates, user) => {
  const task = await Task.findById(taskId);

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  if (user.role === "admin") {
    // Admin can update any task.
  } else if (user.role === "manager") {
    const teamIds = await getManagerTeamIds(user._id);
    const allowedIds = [String(user._id), ...teamIds.map(String)];

    const isAssignedToTeam =
      task.assignedTo && allowedIds.includes(String(task.assignedTo));

    const isCreatedByManager = String(task.createdBy) === String(user._id);

    if (!isAssignedToTeam && !isCreatedByManager) {
      throw new ApiError(403, "You cannot update this task");
    }
  } else if (user.role === "employee") {
    const isAssigned = String(task.assignedTo) === String(user._id);

    if (!isAssigned) {
      throw new ApiError(403, "You cannot update this task");
    }

    const invalidFields = Object.keys(updates).filter(
      (field) => field !== "status",
    );

    if (invalidFields.length > 0) {
      throw new ApiError(403, "Employees can only update task status");
    }
  } else {
    throw new ApiError(403, "You do not have permission to update tasks");
  }

  const data = { ...updates };

  if (data.assignedTo !== undefined) {
    if (data.assignedTo === null) {
      if (user.role !== "admin") {
        throw new ApiError(403, "Only admins can unassign tasks");
      }
    } else {
      data.assignedTo = await validateTaskAssignee(data.assignedTo, user);
    }
  }

  Object.assign(task, data);

  await task.save();

  return await task.populate([
    { path: "assignedTo", select: "name email" },
    { path: "createdBy", select: "name email" },
  ]);
};

// Delete Task
export const deleteTask = async (taskId, user) => {
  const task = await Task.findById(taskId);

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  if (user.role === "admin") {
    await task.deleteOne();
    return task;
  }

  if (user.role === "manager") {
    const teamIds = await getManagerTeamIds(user._id);
    const allowedIds = [String(user._id), ...teamIds.map(String)];

    const isAssignedToTeam =
      task.assignedTo && allowedIds.includes(String(task.assignedTo));

    const isCreatedByManager = String(task.createdBy) === String(user._id);

    if (!isAssignedToTeam && !isCreatedByManager) {
      throw new ApiError(403, "You cannot delete this task");
    }

    await task.deleteOne();
    return task;
  }

  throw new ApiError(403, "You do not have permission to delete tasks");
};
