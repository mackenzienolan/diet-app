import { workflowInputSchema, type WorkflowInput } from "@diet-app/domain";
import { runAiScan } from "@diet-app/service-ai";

export type AiScanWorkflowInput = WorkflowInput & {
  imageUrl: string;
};

export async function runAiScanWorkflow(input: AiScanWorkflowInput) {
  workflowInputSchema.parse(input);
  const result = await runAiScan({ imageUrl: input.imageUrl, userId: input.userId });
  return { requestId: input.requestId, result };
}
