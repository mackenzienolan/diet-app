import { workflowInputSchema, type WorkflowInput } from "@diet-app/domain";
import { mapUsdaRecord } from "@diet-app/service-food-imports";

export type FoodImportsWorkflowInput = WorkflowInput & {
  batchSize: number;
};

export async function runFoodImportsWorkflow(input: FoodImportsWorkflowInput) {
  workflowInputSchema.parse(input);
  const sample = mapUsdaRecord({ fdcId: 1, description: "Sample Food" });
  return {
    requestId: input.requestId,
    imported: input.batchSize,
    sample,
  };
}
