<<<<<<< HEAD

=======
>>>>>>> cead16d7d24294225a51db782d6a846fa8c12940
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
<<<<<<< HEAD
  createActivityController
=======
  createActivityController,
>>>>>>> cead16d7d24294225a51db782d6a846fa8c12940
);

// Get All Activities
router.get(
  "/",
  authorize("admin", "manager", "employee"),
<<<<<<< HEAD
  getAllActivitiesController
=======
  getAllActivitiesController,
>>>>>>> cead16d7d24294225a51db782d6a846fa8c12940
);

// Get Activity By ID
router.get(
  "/:id",
  authorize("admin", "manager", "employee"),
<<<<<<< HEAD
  getActivityByIdController
=======
  getActivityByIdController,
>>>>>>> cead16d7d24294225a51db782d6a846fa8c12940
);

// Update Activity
router.patch(
  "/:id",
  authorize("admin", "manager"),
  validate(updateActivitySchema),
<<<<<<< HEAD
  updateActivityController
);

// Delete Activity
router.delete(
  "/:id",
  authorize("admin", "manager"),
  deleteActivityController
);
=======
  updateActivityController,
);

// Delete Activity
router.delete("/:id", authorize("admin", "manager"), deleteActivityController);
>>>>>>> cead16d7d24294225a51db782d6a846fa8c12940

export default router;
