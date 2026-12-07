import Task from "./task.model.js";
import ApiError from "../../utils/ApiError.js";

export const createTask = async (taskData, userId) => {
  const task = await Task.create({
    ...taskData,
    createdBy: userId,
  });

  return task;
};

export const getAllTasks = async () => {
  return await Task.find()
    .populate("assignedTo", "name email")
    .populate("createdBy", "name email")
    .sort({ dueDate: 1 });
};

export const getTaskById = async (taskId) => {
  const task = await Task.findById(taskId)
    .populate("assignedTo", "name email")
    .populate("createdBy", "name email");

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  return task;
};

export const updateTask = async (taskId, updates) => {
  const task = await Task.findByIdAndUpdate(taskId, updates, {
    new: true,
    runValidators: true,
  })
    .populate("assignedTo", "name email")
    .populate("createdBy", "name email");

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  return task;
};

export const deleteTask = async (taskId) => {
  const task = await Task.findByIdAndDelete(taskId);

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  return task;
};

