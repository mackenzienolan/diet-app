import { workflowInputSchema, type WorkflowInput } from "@diet-app/domain";
import { sendEmail } from "@diet-app/service-email";

export async function runDeleteAccountWorkflow(input: WorkflowInput) {
  workflowInputSchema.parse(input);
  await sendEmail({
    to: "privacy@example.com",
    subject: "Account deletion scheduled",
    body: `User ${input.userId} scheduled deletion.`,
  });
  return { requestId: input.requestId, status: "scheduled" as const };
}
