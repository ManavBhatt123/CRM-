import { Router } from "express";

import {
  createContactController,
  getAllContactsController,
  getContactByIdController,
  updateContactController,
  deleteContactController,
} from "./contact.controller.js";

import protect from "../../middlewares/auth.middleware.js";
import authorize from "../../middlewares/authorize.js";
import validate from "../../middlewares/validate.js";

import {
  createContactSchema,
  updateContactSchema,
} from "./contact.validation.js";

const router = Router();

router.use(protect);

router.post(
  "/",
  authorize("admin", "manager"),
  validate(createContactSchema),
  createContactController,
);

router.get(
  "/",
  authorize("admin", "manager", "employee"),
  getAllContactsController,
);

router.get(
  "/:id",
  authorize("admin", "manager", "employee"),
  getContactByIdController,
);

router.patch(
  "/:id",
  authorize("admin", "manager"),
  validate(updateContactSchema),
  updateContactController,
);

router.delete("/:id", authorize("admin"), deleteContactController);

export default router;
