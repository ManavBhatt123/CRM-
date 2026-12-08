import asyncHandler from "../../utils/asyncHandler.js";

import {
  createTask,
  getAllTasks,
  getTaskById,
  updateTask,
  deleteTask,
} from "./task.service.js";

// Create Task
export const createTaskController = asyncHandler(async (req, res) => {
  const task = await createTask(req.body, req.user);

  return res.status(201).json({
    success: true,
    message: "Task created successfully",
    data: { task },
  });
});

// Get All Tasks
export const getAllTasksController = asyncHandler(async (req, res) => {
  const result = await getAllTasks(req.user, req.query);

  return res.status(200).json({
    success: true,
    data: {
      tasks: result.tasks,
      pagination: result.pagination,
    },
  });
});

// Get Task By ID
export const getTaskByIdController = asyncHandler(async (req, res) => {
  const task = await getTaskById(req.params.id, req.user);

  return res.status(200).json({
    success: true,
    data: { task },
  });
});

// Update Task
export const updateTaskController = asyncHandler(async (req, res) => {
  const task = await updateTask(req.params.id, req.body, req.user);

  return res.status(200).json({
    success: true,
    message: "Task updated successfully",
    data: { task },
  });
});

// Delete Task
export const deleteTaskController = asyncHandler(async (req, res) => {
  await deleteTask(req.params.id, req.user);

  return res.status(200).json({
    success: true,
    message: "Task deleted successfully",
  });
});
