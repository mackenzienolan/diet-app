import { describe, expect, test } from "bun:test";
import { sendEmail } from "./index";

describe("@diet-app/service-email", () => {
  test("queues mock email", async () => {
    const result = await sendEmail({ to: "user@example.com", subject: "Hi", body: "Hello" });
    expect(result.status).toBe("queued");
  });
});
