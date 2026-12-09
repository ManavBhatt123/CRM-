import { Router } from "express";

import authRoutes from "../modules/auth/auth.routes.js";
import userRoutes from "../modules/users/user.routes.js";
import leadRouter from "../modules/leads/lead.routes.js";
import accountRouter from "../modules/accounts/account.routes.js";
import contactRouter from "../modules/contacts/contact.routes.js";
import dealRouter from "../modules/deals/deal.routes.js";
import taskRouter from "../modules/tasks/task.routes.js";
import activityRouter from "../modules/activities/activity.routes.js";
<<<<<<< HEAD


import dashboardRoutes from "../modules/dashboard/dashboard.routes.js";
=======
<<<<<<< HEAD

import dashboardRoutes from "../modules/dashboard/dashboard.routes.js";



=======
<<<<<<< HEAD
import dashboardRoutes from "../modules/dashboard/dashboard.routes.js";


=======
>>>>>>> cead16d7d24294225a51db782d6a846fa8c12940
>>>>>>> f544c88c5e0793655700d29010aa0a43c1ca3906
>>>>>>> 9ccfb3523bb6069c6cca4924d4ade4c764162926

const router = Router();

// Health check
router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Relentra CRM API is running",
  });
});

// Authentication routes
router.use("/auth", authRoutes);

// User management routes
router.use("/users", userRoutes);

router.use("/leads", leadRouter);

router.use("/accounts", accountRouter);

router.use("/contacts", contactRouter);

router.use("/deals", dealRouter);

router.use("/tasks", taskRouter);

router.use("/activities", activityRouter);

<<<<<<< HEAD
router.use("/dashboard", dashboardRoutes);


=======
<<<<<<< HEAD

router.use("/dashboard", dashboardRoutes);


=======
<<<<<<< HEAD
router.use("/dashboard", dashboardRoutes);

=======
>>>>>>> cead16d7d24294225a51db782d6a846fa8c12940
>>>>>>> f544c88c5e0793655700d29010aa0a43c1ca3906
>>>>>>> 9ccfb3523bb6069c6cca4924d4ade4c764162926
export default router;
