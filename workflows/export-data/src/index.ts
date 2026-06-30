import { workflowInputSchema, type WorkflowInput } from "@diet-app/domain";
import { sendEmail } from "@diet-app/service-email";

export type ExportDataWorkflowInput = WorkflowInput & {
  email: string;
};

export async function runExportDataWorkflow(input: ExportDataWorkflowInput) {
  workflowInputSchema.parse(input);
  const exportUrl = `https://example.com/exports/${input.requestId}`;
  await sendEmail({
    to: input.email,
    subject: "Your data export is ready",
    body: `Download: ${exportUrl}`,
  });
  return { requestId: input.requestId, exportUrl };
}
