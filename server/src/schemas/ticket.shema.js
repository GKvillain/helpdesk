import { z } from "zod";

export const createTicketSchema = z.object({
  title: z.string().trim().min(3).max(200),

  description: z.string().trim().min(10),

  categoryId: z.number().int().positive(),

  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
});

export const updateTicketSchema = z
  .object({
    title: z.string().trim().min(3).max(200).optional(),

    description: z.string().trim().min(10).optional(),

    categoryId: z.number().int().positive().optional(),

    priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const updateStatusSchema = z.object({
  status: z.enum(["IN_PROGRESS", "RESOLVED", "CLOSED"]),
});

export const assignTicketSchema = z.object({
  assigneeId: z.number().int().positive(),
});
