export type EmailMessage = {
  to: string;
  subject: string;
  body: string;
};

export type EmailSendResult = {
  id: string;
  status: "queued" | "sent";
};

export async function sendEmail(message: EmailMessage): Promise<EmailSendResult> {
  return {
    id: `mock-${message.to}-${Date.now()}`,
    status: "queued",
  };
}
