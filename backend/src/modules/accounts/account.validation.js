import { z } from "zod";

export const createAccountSchema = z.object({
  name: z.string().trim().min(2).max(100),
  industry: z.string().trim().max(100).optional(),
  website: z.string().trim().url().optional().or(z.literal("")),
  email: z.string().trim().email().optional().or(z.literal("")),
  phone: z.string().trim().max(20).optional(),
  address: z.string().trim().max(300).optional(),
  description: z.string().trim().max(1000).optional(),
  owner: z.string().optional(),
});

export const updateAccountSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  industry: z.string().trim().max(100).optional(),
  website: z.string().trim().url().optional().or(z.literal("")),
  email: z.string().trim().email().optional().or(z.literal("")),
  phone: z.string().trim().max(20).optional(),
  address: z.string().trim().max(300).optional(),
  description: z.string().trim().max(1000).optional(),
  owner: z.string().nullable().optional(),
});
