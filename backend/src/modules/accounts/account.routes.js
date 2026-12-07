import { Router } from "express";

import {
  createAccountController,
  getAllAccountsController,
  getAccountByIdController,
  updateAccountController,
  deleteAccountController,
} from "./account.controller.js";

import protect from "../../middlewares/auth.middleware.js";
import authorize from "../../middlewares/authorize.js";
import validate from "../../middlewares/validate.js";

import {
  createAccountSchema,
  updateAccountSchema,
} from "./account.validation.js";

const router = Router();

router.use(protect);

// Create account
router.post(
  "/",
  authorize("admin", "manager"),
  validate(createAccountSchema),
  createAccountController,
);

// Get all accounts
router.get(
  "/",
  authorize("admin", "manager", "employee"),
  getAllAccountsController,
);

// Get account by ID
router.get(
  "/:id",
  authorize("admin", "manager", "employee"),
  getAccountByIdController,
);

// Update account
router.patch(
  "/:id",
  authorize("admin", "manager"),
  validate(updateAccountSchema),
  updateAccountController,
);

// Delete account
router.delete("/:id", authorize("admin"), deleteAccountController);

export default router;
