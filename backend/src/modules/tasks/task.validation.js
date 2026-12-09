import { z } from "zod";

const taskTypes = ["call", "meeting", "email", "follow_up", "other"];

const taskStatuses = ["pending", "in_progress", "completed", "cancelled"];

const taskPriorities = ["low", "medium", "high"];

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

const relatedToSchema = z.enum(["lead", "contact", "account", "deal"]);

const validateRelationship = (data) => {
  const hasRelatedTo = data.relatedTo != null;
  const hasRelatedId = data.relatedId != null;

  return hasRelatedTo === hasRelatedId;
};

export const createTaskSchema = z
  .object({
    title: z.string().trim().min(2).max(150),

    description: z.string().trim().max(1000).optional(),

    type: z.enum(taskTypes).optional(),

    status: z.enum(taskStatuses).optional(),

    priority: z.enum(taskPriorities).optional(),

    dueDate: z.string().datetime(),

    assignedTo: objectIdSchema.optional(),

    relatedTo: relatedToSchema.nullable().optional(),

    relatedId: objectIdSchema.nullable().optional(),
  })
  .strict()
  .refine(validateRelationship, {
    message: "relatedTo and relatedId must both be provided or both be null",
    path: ["relatedId"],
  });

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(2).max(150).optional(),

    description: z.string().trim().max(1000).optional(),

    type: z.enum(taskTypes).optional(),

    status: z.enum(taskStatuses).optional(),

    priority: z.enum(taskPriorities).optional(),

    dueDate: z.string().datetime().optional(),

    assignedTo: objectIdSchema.nullable().optional(),

    relatedTo: relatedToSchema.nullable().optional(),

    relatedId: objectIdSchema.nullable().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });
