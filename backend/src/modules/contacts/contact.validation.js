import { z } from "zod";

export const createContactSchema = z.object({
  firstName: z.string().trim().min(2).max(50),
  lastName: z.string().trim().min(2).max(50),
  email: z.string().trim().email().optional().or(z.literal("")),
  phone: z.string().trim().max(20).optional(),
  jobTitle: z.string().trim().max(100).optional(),
  account: z.string().optional(),
  owner: z.string().optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const updateContactSchema = z.object({
  firstName: z.string().trim().min(2).max(50).optional(),
  lastName: z.string().trim().min(2).max(50).optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
  phone: z.string().trim().max(20).optional(),
  jobTitle: z.string().trim().max(100).optional(),
  account: z.string().nullable().optional(),
  owner: z.string().nullable().optional(),
  notes: z.string().trim().max(1000).optional(),
});
