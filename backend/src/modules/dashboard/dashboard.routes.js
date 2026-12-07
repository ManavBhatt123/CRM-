import { Router } from "express";

import { getDashboardStatsController } from "./dashboard.controller.js";

import protect from "../../middlewares/auth.middleware.js";
import authorize from "../../middlewares/authorize.js";

const router = Router();

router.use(protect);

router.get(
  "/stats",
  authorize("admin", "manager", "employee"),
  getDashboardStatsController,
);

export default router;
