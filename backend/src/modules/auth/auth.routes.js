import { Router } from "express";

import { register, login, getMe } from "./auth.controller.js";

import validate from "../../middlewares/validate.js";
import protect from "../../middlewares/auth.middleware.js";

import { registerSchema, loginSchema } from "./auth.validation.js";

const router = Router();

router.post("/register", validate(registerSchema), register);

router.post("/login", validate(loginSchema), login);

router.get("/me", protect, getMe);

export default router;
