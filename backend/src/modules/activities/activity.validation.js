import { z } from "zod";

const activityTypes = ["call", "meeting", "email", "note"];

export const createActivitySchema = z.object({
  subject: z.string().trim().min(2).max(150),
  description: z.string().trim().max(1000).optional(),
  type: z.enum(activityTypes),
  outcome: z.string().trim().max(500).optional(),
  activityDate: z.string().datetime(),
  relatedTo: z.enum(["lead", "contact", "account", "deal"]),
  relatedId: z.string().min(1),
});

export const updateActivitySchema = z.object({
  subject: z.string().trim().min(2).max(150).optional(),
  description: z.string().trim().max(1000).optional(),
  type: z.enum(activityTypes).optional(),
  outcome: z.string().trim().max(500).optional(),
  activityDate: z.string().datetime().optional(),
});
