import { Router } from "express";

import {
  createTaskController,
  getAllTasksController,
  getTaskByIdController,
  updateTaskController,
  deleteTaskController,
} from "./task.controller.js";

import protect from "../../middlewares/auth.middleware.js";
import authorize from "../../middlewares/authorize.js";
import validate from "../../middlewares/validate.js";

import { createTaskSchema, updateTaskSchema } from "./task.validation.js";

const router = Router();

router.use(protect);

router.post(
  "/",
  authorize("admin", "manager", "employee"),
  validate(createTaskSchema),
  createTaskController,
);

router.get(
  "/",
  authorize("admin", "manager", "employee"),
  getAllTasksController,
);

router.get(
  "/:id",
  authorize("admin", "manager", "employee"),
  getTaskByIdController,
);

router.patch(
  "/:id",
  authorize("admin", "manager", "employee"),
  validate(updateTaskSchema),
  updateTaskController,
);

router.delete("/:id", authorize("admin", "manager"), deleteTaskController);

export default router;
