import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

const leadSources = [
  "website",
  "referral",
  "social_media",
  "advertisement",
  "cold_call",
  "other",
];

const leadStatuses = ["new", "contacted", "qualified", "converted", "lost"];

export const createLeadSchema = z
  .object({
    firstName: z.string().trim().min(2).max(50),

    lastName: z.string().trim().min(2).max(50),

    email: z.string().trim().email().toLowerCase().optional().or(z.literal("")),

    phone: z.string().trim().optional(),

    company: z.string().trim().optional(),

    source: z.enum(leadSources).optional(),

    assignedTo: objectIdSchema.optional(),

    notes: z.string().trim().max(1000).optional(),
  })
  .strict();

export const updateLeadSchema = z
  .object({
    firstName: z.string().trim().min(2).max(50).optional(),

    lastName: z.string().trim().min(2).max(50).optional(),

    email: z.string().trim().email().toLowerCase().optional().or(z.literal("")),

    phone: z.string().trim().optional(),

    company: z.string().trim().optional(),

    source: z.enum(leadSources).optional(),

    status: z.enum(leadStatuses).optional(),

    assignedTo: objectIdSchema.nullable().optional(),

    notes: z.string().trim().max(1000).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });
