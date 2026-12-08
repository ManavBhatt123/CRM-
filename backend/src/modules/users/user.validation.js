import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

const userRoles = ["admin", "manager", "employee"];

export const createUserSchema = z
  .object({
    name: z.string().trim().min(2).max(50),

    email: z.string().trim().email().toLowerCase(),

    password: z.string().min(8).max(72),

    role: z.enum(userRoles),

    manager: objectIdSchema.optional(),
  })
  .strict();

export const updateUserSchema = z
  .object({
    name: z.string().trim().min(2).max(50).optional(),

    role: z.enum(userRoles).optional(),

    manager: objectIdSchema.nullable().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export const updateUserStatusSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict();
