import { z } from "zod";

const taskTypes = ["call", "meeting", "email", "follow_up", "other"];

const taskStatuses = ["pending", "in_progress", "completed", "cancelled"];

const taskPriorities = ["low", "medium", "high"];

export const createTaskSchema = z.object({
  title: z.string().trim().min(2).max(150),

  description: z.string().trim().max(1000).optional(),

  type: z.enum(taskTypes).optional(),

  status: z.enum(taskStatuses).optional(),

  priority: z.enum(taskPriorities).optional(),

  dueDate: z.string().datetime(),

  assignedTo: z.string().optional(),

  relatedTo: z
    .enum(["lead", "contact", "account", "deal"])
    .nullable()
    .optional(),

  relatedId: z.string().nullable().optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(2).max(150).optional(),

  description: z.string().trim().max(1000).optional(),

  type: z.enum(taskTypes).optional(),

  status: z.enum(taskStatuses).optional(),

  priority: z.enum(taskPriorities).optional(),

  dueDate: z.string().datetime().optional(),

  assignedTo: z.string().nullable().optional(),

  relatedTo: z
    .enum(["lead", "contact", "account", "deal"])
    .nullable()
    .optional(),

  relatedId: z.string().nullable().optional(),
});
