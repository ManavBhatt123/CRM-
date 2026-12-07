import { z } from "zod";

export const createLeadSchema = z.object({
  firstName: z.string().trim().min(2).max(50),
  lastName: z.string().trim().min(2).max(50),

  email: z.string().trim().email().toLowerCase().optional().or(z.literal("")),
  phone: z.string().trim().optional(),
  company: z.string().trim().optional(),

  source: z
    .enum([
      "website",
      "referral",
      "social_media",
      "advertisement",
      "cold_call",
      "other",
    ])
    .optional(),

  assignedTo: z.string().optional(),

  notes: z.string().trim().max(1000).optional(),
});

export const updateLeadSchema = z.object({
  firstName: z.string().trim().min(2).max(50).optional(),
  lastName: z.string().trim().min(2).max(50).optional(),

  email: z.string().trim().email().toLowerCase().optional().or(z.literal("")),
  phone: z.string().trim().optional(),
  company: z.string().trim().optional(),

  source: z
    .enum([
      "website",
      "referral",
      "social_media",
      "advertisement",
      "cold_call",
      "other",
    ])
    .optional(),

  status: z
    .enum(["new", "contacted", "qualified", "converted", "lost"])
    .optional(),

  assignedTo: z.string().nullable().optional(),

  notes: z.string().trim().max(1000).optional(),
});
