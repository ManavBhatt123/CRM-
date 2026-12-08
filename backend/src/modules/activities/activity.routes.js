import { Router } from "express";

import {
  createActivityController,
  getAllActivitiesController,
  getActivityByIdController,
  updateActivityController,
  deleteActivityController,
} from "./activity.controller.js";

import protect from "../../middlewares/auth.middleware.js";
import authorize from "../../middlewares/authorize.js";
import validate from "../../middlewares/validate.js";

import {
  createActivitySchema,
  updateActivitySchema,
} from "./activity.validation.js";

const router = Router();

router.use(protect);

// Create Activity
router.post(
  "/",
  authorize("admin", "manager", "employee"),
  validate(createActivitySchema),
);

// Get All Activities
router.get(
  "/",
  authorize("admin", "manager", "employee"),
)

// Get Activity By ID
router.get(
  "/:id",
  authorize("admin", "manager", "employee"),
)

// Update Activity
router.patch(
  "/:id",
  authorize("admin", "manager"),
  validate(updateActivitySchema),
  updateActivityController
);

// Delete Activity
router.delete(
  "/:id",
  authorize("admin", "manager"),
  deleteActivityController
);

  updateActivityController,

// Delete Activity
router.delete("/:id", authorize("admin", "manager"), deleteActivityController);

export default router;
