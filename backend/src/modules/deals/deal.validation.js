import { z } from "zod";

const dealStages = [
  "qualification",
  "needs_analysis",
  "proposal",
  "negotiation",
  "won",
  "lost",
];

export const createDealSchema = z.object({
  title: z.string().trim().min(2).max(150),
  description: z.string().trim().max(1000).optional(),
  value: z.number().min(0),
  currency: z.string().trim().length(3).optional(),
  stage: z.enum(dealStages).optional(),
  expectedCloseDate: z.string().datetime().optional().or(z.literal("")),
  account: z.string().optional(),
  contact: z.string().optional(),
  owner: z.string().optional(),
});

export const updateDealSchema = z.object({
  title: z.string().trim().min(2).max(150).optional(),
  description: z.string().trim().max(1000).optional(),
  value: z.number().min(0).optional(),
  currency: z.string().trim().length(3).optional(),
  stage: z.enum(dealStages).optional(),
  expectedCloseDate: z.string().datetime().nullable().optional(),
  account: z.string().nullable().optional(),
  contact: z.string().nullable().optional(),
  owner: z.string().nullable().optional(),
});
