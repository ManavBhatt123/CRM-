import { Router } from "express";

import {
  createUserController,
  getAllUsersController,
  getUserByIdController,
  updateUserController,
  updateUserStatusController,
  getTeamMembersController,
} from "./user.controller.js";

import {
  createUserSchema,
  updateUserSchema,
  updateUserStatusSchema,
} from "./user.validation.js";

import validate from "../../middlewares/validate.js";
import protect from "../../middlewares/auth.middleware.js";
import authorize from "../../middlewares/authorize.js";



const router = Router();

// All user-management routes require authentication
router.use(protect);

// Only admins can create users
router.post(
  "/",
  authorize("admin"),
  validate(createUserSchema),
  createUserController,
);

// Only admins can view all users
router.get("/", authorize("admin"), getAllUsersController);

router.get("/team", authorize("manager"), getTeamMembersController);

// Only admins can view an individual user
router.get("/:id", authorize("admin"), getUserByIdController);


// Update user — Admin only
router.patch(
  "/:id",
  authorize("admin"),
  validate(updateUserSchema),
  updateUserController
);

// Activate or deactivate user — Admin only
router.patch(
  "/:id/status",
  authorize("admin"),
  validate(updateUserStatusSchema),
  updateUserStatusController
);


export default router;
