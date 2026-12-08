import { z } from "zod";

const dealStages = [
  "qualification",
  "needs_analysis",
  "proposal",
  "negotiation",
  "won",
  "lost",
];

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

const currencySchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z]{3}$/, "Currency must be a 3-letter code")
  .transform((value) => value.toUpperCase());

export const createDealSchema = z
  .object({
    title: z.string().trim().min(2).max(150),
    description: z.string().trim().max(1000).optional(),
    value: z.number().finite().min(0),
    currency: currencySchema.optional(),
    stage: z.enum(dealStages).optional(),
    expectedCloseDate: z.string().datetime().optional(),
    account: objectIdSchema.optional(),
    contact: objectIdSchema.optional(),
    owner: objectIdSchema.optional(),
  })
  .strict();

export const updateDealSchema = z
  .object({
    title: z.string().trim().min(2).max(150).optional(),
    description: z.string().trim().max(1000).optional(),
    value: z.number().finite().min(0).optional(),
    currency: currencySchema.optional(),
    stage: z.enum(dealStages).optional(),
    expectedCloseDate: z.string().datetime().nullable().optional(),
    account: objectIdSchema.nullable().optional(),
    contact: objectIdSchema.nullable().optional(),
    owner: objectIdSchema.nullable().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });
