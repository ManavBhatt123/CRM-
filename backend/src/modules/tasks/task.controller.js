import asyncHandler from "../../utils/asyncHandler.js";

import {
  createTask,
  getAllTasks,
  getTaskById,
  updateTask,
  deleteTask,
} from "./task.service.js";

export const createTaskController = asyncHandler(async (req, res) => {
  const task = await createTask(req.body, req.user._id);

  return res.status(201).json({
    success: true,
    message: "Task created successfully",
    data: { task },
  });
});

export const getAllTasksController = asyncHandler(async (req, res) => {
  const tasks = await getAllTasks(req.user);

  return res.status(200).json({
    success: true,
    data: { tasks },
  });
});

export const getTaskByIdController = asyncHandler(async (req, res) => {
  const task = await getTaskById(req.params.id, req.user);

  return res.status(200).json({
    success: true,
    data: { task },
  });
});

export const updateTaskController = asyncHandler(async (req, res) => {
  const task = await updateTask(req.params.id, req.body, req.user);

  return res.status(200).json({
    success: true,
    message: "Task updated successfully",
    data: { task },
  });
});

export const deleteTaskController = asyncHandler(async (req, res) => {
  await deleteTask(req.params.id, req.user);

  return res.status(200).json({
    success: true,
    message: "Task deleted successfully",
  });
});
