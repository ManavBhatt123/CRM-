import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

const emailSchema = z.string().trim().email().optional().or(z.literal(""));

export const createContactSchema = z
  .object({
    firstName: z.string().trim().min(2).max(50),

    lastName: z.string().trim().min(2).max(50),

    email: emailSchema,

    phone: z.string().trim().max(20).optional(),

    jobTitle: z.string().trim().max(100).optional(),

    account: objectIdSchema.optional(),

    owner: objectIdSchema.optional(),

    notes: z.string().trim().max(1000).optional(),
  })
  .strict();

export const updateContactSchema = z
  .object({
    firstName: z.string().trim().min(2).max(50).optional(),

    lastName: z.string().trim().min(2).max(50).optional(),

    email: emailSchema,

    phone: z.string().trim().max(20).optional(),

    jobTitle: z.string().trim().max(100).optional(),

    account: objectIdSchema.nullable().optional(),

    owner: objectIdSchema.nullable().optional(),

    notes: z.string().trim().max(1000).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });
