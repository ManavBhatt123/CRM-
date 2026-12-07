import Task from "./task.model.js";
import ApiError from "../../utils/ApiError.js";
import User from "../../models/user.model.js";

export const createTask = async (taskData, userId) => {
  const task = await Task.create({
    ...taskData,
    createdBy: userId,
  });

  return task;
};

export const getAllTasks = async (user) => {
  let filter = {};

  if (user.role === "employee") {
    filter = {
      $or: [{ assignedTo: user._id }, { createdBy: user._id }],
    };
  }

  if (user.role === "manager") {
    const User = (await import("../../models/user.model.js")).default;

    const teamMembers = await User.find({
      manager: user._id,
    }).select("_id");

    const teamIds = teamMembers.map((member) => member._id);

    filter = {
      $or: [
        { assignedTo: { $in: [...teamIds, user._id] } },
        { createdBy: user._id },
      ],
    };
  }

  return await Task.find(filter)
    .populate("assignedTo", "name email")
    .populate("createdBy", "name email")
    .sort({ dueDate: 1 });
};

export const getTaskById = async (taskId, user) => {
  const task = await Task.findById(taskId);

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  if (user.role === "employee") {
    const isAssigned = task.assignedTo?.toString() === user._id.toString();

    const isCreator = task.createdBy.toString() === user._id.toString();

    if (!isAssigned && !isCreator) {
      throw new ApiError(403, "You cannot access this task");
    }
  }

  if (user.role === "manager") {
    const teamMembers = await User.find({
      manager: user._id,
    }).select("_id");

    const allowedIds = [
      user._id.toString(),
      ...teamMembers.map((member) => member._id.toString()),
    ];

    const isAssignedToTeam =
      task.assignedTo && allowedIds.includes(task.assignedTo.toString());

    const isCreatedByManager =
      task.createdBy.toString() === user._id.toString();

    if (!isAssignedToTeam && !isCreatedByManager) {
      throw new ApiError(403, "You cannot access this task");
    }
  }

  return await task.populate([
    { path: "assignedTo", select: "name email" },
    { path: "createdBy", select: "name email" },
  ]);
};

export const updateTask = async (taskId, updates, user) => {
  const task = await Task.findById(taskId);

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  // Admin can update any task
  if (user.role === "admin") {
    Object.assign(task, updates);
  }

  // Manager can update tasks assigned to themselves or their team
  else if (user.role === "manager") {
    const teamMembers = await User.find({
      manager: user._id,
    }).select("_id");

    const allowedIds = [
      user._id.toString(),
      ...teamMembers.map((member) => member._id.toString()),
    ];

    const isAssignedToTeam =
      task.assignedTo &&
      allowedIds.includes(task.assignedTo.toString());

    const isCreatedByManager =
      task.createdBy.toString() === user._id.toString();

    if (!isAssignedToTeam && !isCreatedByManager) {
      throw new ApiError(403, "You cannot update this task");
    }

    Object.assign(task, updates);
  }

  // Employee can only update the status of their assigned tasks
  else if (user.role === "employee") {
    const isAssigned =
      task.assignedTo?.toString() === user._id.toString();

    if (!isAssigned) {
      throw new ApiError(403, "You cannot update this task");
    }

    const allowedFields = ["status"];
    const invalidFields = Object.keys(updates).filter(
      (field) => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
      throw new ApiError(
        403,
        "Employees can only update task status"
      );
    }

    Object.assign(task, updates);
  }

  await task.save();

  return await task.populate([
    { path: "assignedTo", select: "name email" },
    { path: "createdBy", select: "name email" },
  ]);
};

export const deleteTask = async (taskId, user) => {
  const task = await Task.findById(taskId);

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  // Admin can delete any task
  if (user.role === "admin") {
    await task.deleteOne();
    return task;
  }

  // Manager can delete tasks assigned to themselves or their team,
  // plus tasks they created
  if (user.role === "manager") {
    const teamMembers = await User.find({
      manager: user._id,
    }).select("_id");

    const allowedIds = [
      user._id.toString(),
      ...teamMembers.map((member) => member._id.toString()),
    ];

    const isAssignedToTeam =
      task.assignedTo && allowedIds.includes(task.assignedTo.toString());

    const isCreatedByManager =
      task.createdBy.toString() === user._id.toString();

    if (!isAssignedToTeam && !isCreatedByManager) {
      throw new ApiError(403, "You cannot delete this task");
    }

    await task.deleteOne();
    return task;
  }

  throw new ApiError(403, "You do not have permission to delete tasks");
};



