import { Router } from "express";

import {
  createDealController,
  getAllDealsController,
  getDealByIdController,
  updateDealController,
  deleteDealController,
} from "./deal.controller.js";

import protect from "../../middlewares/auth.middleware.js";
import authorize from "../../middlewares/authorize.js";
import validate from "../../middlewares/validate.js";

import { createDealSchema, updateDealSchema } from "./deal.validation.js";

const router = Router();

router.use(protect);

router.post(
  "/",
  authorize("admin", "manager"),
  validate(createDealSchema),
  createDealController,
);

router.get(
  "/",
  authorize("admin", "manager", "employee"),
  getAllDealsController,
);

router.get(
  "/:id",
  authorize("admin", "manager", "employee"),
  getDealByIdController,
);

router.patch(
  "/:id",
  authorize("admin", "manager"),
  validate(updateDealSchema),
  updateDealController,
);

router.delete("/:id", authorize("admin"), deleteDealController);

export default router;
