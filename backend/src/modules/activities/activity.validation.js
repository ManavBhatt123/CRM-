import { z } from "zod";

const activityTypes = ["call", "meeting", "email", "note"];

const relatedTypes = ["lead", "contact", "account", "deal"];

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

export const createActivitySchema = z
  .object({
    subject: z.string().trim().min(2).max(150),

    description: z.string().trim().max(1000).optional(),

    type: z.enum(activityTypes),

    outcome: z.string().trim().max(500).optional(),

    activityDate: z.string().datetime(),

    relatedTo: z.enum(relatedTypes),

    relatedId: objectIdSchema,
  })
  .strict();

export const updateActivitySchema = z
  .object({
    subject: z.string().trim().min(2).max(150).optional(),

    description: z.string().trim().max(1000).optional(),

    type: z.enum(activityTypes).optional(),

    outcome: z.string().trim().max(500).optional(),

    activityDate: z.string().datetime().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });
