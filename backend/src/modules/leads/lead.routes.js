import { Router } from "express";

import {
  createLeadController,
  getAllLeadsController,
  getLeadByIdController,
  updateLeadController,
  deleteLeadController,
} from "./lead.controller.js";

import validate from "../../middlewares/validate.js";
import protect from "../../middlewares/auth.middleware.js";
import authorize from "../../middlewares/authorize.js";

import { createLeadSchema, updateLeadSchema } from "./lead.validation.js";

const router = Router();

router.use(protect);

// Create a lead
router.post(
  "/",
  authorize("admin", "manager", "employee"),
  validate(createLeadSchema),
  createLeadController,
);

// Get all leads (results are filtered by role in the service)
router.get(
  "/",
  authorize("admin", "manager", "employee"),
  getAllLeadsController,
);

router.get(
  "/:id",
  authorize("admin", "manager", "employee"),
  getLeadByIdController,
);

router.patch(
  "/:id",
  authorize("admin", "manager", "employee"),
  validate(updateLeadSchema),
  updateLeadController,
);

// Delete a lead (Admin and Manager only)
router.delete(
  "/:id",
  authorize("admin", "manager"),
  deleteLeadController,
);

export default router;
