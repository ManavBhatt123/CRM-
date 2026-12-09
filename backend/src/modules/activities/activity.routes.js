<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
<<<<<<< HEAD

=======
>>>>>>> cead16d7d24294225a51db782d6a846fa8c12940
>>>>>>> f544c88c5e0793655700d29010aa0a43c1ca3906
>>>>>>> 9ccfb3523bb6069c6cca4924d4ade4c764162926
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
  createActivityController,
=======
<<<<<<< HEAD
=======
<<<<<<< HEAD
  createActivityController
=======
  createActivityController,
>>>>>>> cead16d7d24294225a51db782d6a846fa8c12940
>>>>>>> f544c88c5e0793655700d29010aa0a43c1ca3906
>>>>>>> 9ccfb3523bb6069c6cca4924d4ade4c764162926
);

// Get All Activities
router.get(
  "/",
  authorize("admin", "manager", "employee"),
<<<<<<< HEAD
=======
<<<<<<< HEAD
)
=======
<<<<<<< HEAD
  getAllActivitiesController
=======
>>>>>>> 9ccfb3523bb6069c6cca4924d4ade4c764162926
  getAllActivitiesController,
);
<<<<<<< HEAD
=======
>>>>>>> f544c88c5e0793655700d29010aa0a43c1ca3906
>>>>>>> 9ccfb3523bb6069c6cca4924d4ade4c764162926

// Get Activity By ID
router.get(
  "/:id",
  authorize("admin", "manager", "employee"),
<<<<<<< HEAD
=======
<<<<<<< HEAD
)
=======
<<<<<<< HEAD
  getActivityByIdController
=======
>>>>>>> 9ccfb3523bb6069c6cca4924d4ade4c764162926
  getActivityByIdController,
);
<<<<<<< HEAD
=======
>>>>>>> f544c88c5e0793655700d29010aa0a43c1ca3906
>>>>>>> 9ccfb3523bb6069c6cca4924d4ade4c764162926

// Update Activity
router.patch(
  "/:id",
  authorize("admin", "manager"),
  validate(updateActivitySchema),
<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> f544c88c5e0793655700d29010aa0a43c1ca3906
  updateActivityController
);

// Delete Activity
router.delete(
  "/:id",
  authorize("admin", "manager"),
  deleteActivityController
);
<<<<<<< HEAD

  updateActivityController,

// Delete Activity
router.delete("/:id", authorize("admin", "manager"), deleteActivityController);
=======
=======
>>>>>>> 9ccfb3523bb6069c6cca4924d4ade4c764162926
  updateActivityController,
);

// Delete Activity
router.delete("/:id", authorize("admin", "manager"), deleteActivityController);
<<<<<<< HEAD
=======
>>>>>>> cead16d7d24294225a51db782d6a846fa8c12940
>>>>>>> f544c88c5e0793655700d29010aa0a43c1ca3906
>>>>>>> 9ccfb3523bb6069c6cca4924d4ade4c764162926

export default router;
