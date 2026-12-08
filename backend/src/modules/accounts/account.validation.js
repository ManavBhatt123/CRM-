import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

const emailSchema = z.string().trim().email().optional().or(z.literal(""));

const websiteSchema = z.string().trim().url().optional().or(z.literal(""));

export const createAccountSchema = z
  .object({
    name: z.string().trim().min(2).max(100),

    industry: z.string().trim().max(100).optional(),

    website: websiteSchema,

    email: emailSchema,

    phone: z.string().trim().max(20).optional(),

    address: z.string().trim().max(300).optional(),

    description: z.string().trim().max(1000).optional(),

    owner: objectIdSchema.optional(),
  })
  .strict();

export const updateAccountSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),

    industry: z.string().trim().max(100).optional(),

    website: websiteSchema,

    email: emailSchema,

    phone: z.string().trim().max(20).optional(),

    address: z.string().trim().max(300).optional(),

    description: z.string().trim().max(1000).optional(),

    owner: objectIdSchema.nullable().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });
