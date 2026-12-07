import { z } from "zod";

export const createUserSchema = z.object({
  name: z.string().trim().min(2).max(50),

  email: z.string().trim().email().toLowerCase(),

  password: z.string().min(8).max(72),

  role: z.enum(["admin", "manager", "employee"]),

  manager: z.string().optional(),
});

// Update user validation
export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(50).optional(),

  role: z.enum(["admin", "manager", "employee"]).optional(),

  manager: z.string().nullable().optional(),
});

// Update account status validation
export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});
