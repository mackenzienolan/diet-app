export const DOMAIN_VERSION = "0.1.0";

export * from "./ids";
export * from "./nutrition";
export * from "./food-trust";
export * from "./entities";
export * from "./safety";
export * from "./onboarding";
export * from "./pricing";
export * from "./source-labels";
export * from "./search";
export * from "./ai-scan";
export * from "./progress";

// Backward-compatible exports for workflow packages (Plan 001).
import { z } from "zod";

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
