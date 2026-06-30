import { z } from "zod";

export const DOMAIN_VERSION = "0.0.0";

export const placeholderUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
});

export type PlaceholderUser = z.infer<typeof placeholderUserSchema>;

export const workflowInputSchema = z.object({
  userId: z.string().uuid(),
  requestId: z.string().uuid(),
});

export type WorkflowInput = z.infer<typeof workflowInputSchema>;
