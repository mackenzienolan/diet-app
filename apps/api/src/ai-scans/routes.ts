import { Hono } from "hono";
import {
  confirmAiScanRequestSchema,
  createAiScanRequestSchema,
  createAiScanResponseSchema,
  rejectAiScanRequestSchema,
} from "@diet-app/domain";
import {
  createMealPhotoProviderFromEnv,
  createMemoryBlobStore,
  createVercelBlobStore,
  type BlobStore,
  type MealPhotoProvider,
} from "@diet-app/service-ai";
import { createWorkflowRequestId, runAiScanWorkflow } from "@diet-app/workflow-ai-scan";
import type { AuthInstance } from "../auth/create-auth";
import type { FoodStore } from "../foods/types";
import type { ProfileStore } from "../profile/store";
import { checkAiScanMetering } from "./metering";
import type { AiScanStore } from "./store";

export type AiScanRouteDeps = {
  auth: AuthInstance;
  profileStore: ProfileStore;
  aiScanStore: AiScanStore;
  foodStore?: FoodStore;
  blobStore?: BlobStore;
  provider?: MealPhotoProvider;
  processInline?: boolean;
};

async function matchFoodName(
  foodStore: FoodStore | undefined,
  name: string,
): Promise<string | undefined> {
  if (!foodStore) return undefined;
  const results = await foodStore.searchPublicFoods(name, 3);
  const exact = results.find((item) => item.name.toLowerCase() === name.toLowerCase());
  return exact?.id ?? results[0]?.id;
}

export function createAiScanRoutes(deps: AiScanRouteDeps) {
  const blobStore = deps.blobStore ?? createVercelBlobStore();
  const provider = deps.provider ?? createMealPhotoProviderFromEnv();
  const processInline = deps.processInline ?? process.env.AI_SCAN_INLINE_PROCESSING !== "false";

  return new Hono()
    .post("/v1/ai-scans", async (c) => {
      const session = await deps.auth.api.getSession({ headers: c.req.raw.headers });
      if (!session?.user) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const user = await deps.profileStore.ensureUserForAuth({
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
      });

      const body = await c.req.json();
      const parsed = createAiScanRequestSchema.safeParse(body);
      if (!parsed.success) {
        return c.json({ error: "Validation failed", errors: parsed.error.issues }, 422);
      }

      const entitlement = await deps.aiScanStore.getEntitlement(user.id);
      const metering = checkAiScanMetering(entitlement);
      if (!metering.allowed) {
        return c.json(
          {
            error: metering.reason,
            message: metering.message,
          },
          metering.reason === "disabled" ? 503 : 429,
        );
      }

      const scan = await deps.aiScanStore.createScan(user.id, parsed.data);
      const upload = await blobStore.createUploadTarget({
        scanId: scan.id,
        userId: user.id,
        contentType: parsed.data.contentType,
        byteSize: parsed.data.byteSize,
      });

      await deps.aiScanStore.updateScan(scan.id, user.id, {
        imageRef: upload.imageRef,
        mealGroup: parsed.data.mealGroup,
        localDate: parsed.data.localDate,
      });
      await deps.aiScanStore.incrementScanUsage(user.id);

      if (processInline) {
        void runAiScanWorkflow(
          {
            userId: user.id,
            requestId: createWorkflowRequestId(),
            scanId: scan.id,
            imageRef: upload.imageRef,
          },
          {
            store: deps.aiScanStore,
            provider,
            blobStore,
            matchFood: (name) => matchFoodName(deps.foodStore, name),
          },
        );
      }

      const refreshed = (await deps.aiScanStore.getScan(scan.id, user.id)) ?? scan;
      const response = createAiScanResponseSchema.parse({
        scan: refreshed,
        uploadUrl: upload.uploadUrl,
        uploadToken: upload.uploadToken,
      });
      return c.json(response, 201);
    })
    .get("/v1/ai-scans/:id", async (c) => {
      const session = await deps.auth.api.getSession({ headers: c.req.raw.headers });
      if (!session?.user) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const user = await deps.profileStore.ensureUserForAuth({
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
      });

      const scan = await deps.aiScanStore.getScan(c.req.param("id"), user.id);
      if (!scan) {
        return c.json({ error: "Not found" }, 404);
      }
      return c.json({ scan });
    })
    .post("/v1/ai-scans/:id/confirm", async (c) => {
      const session = await deps.auth.api.getSession({ headers: c.req.raw.headers });
      if (!session?.user) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const user = await deps.profileStore.ensureUserForAuth({
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
      });

      const scan = await deps.aiScanStore.getScan(c.req.param("id"), user.id);
      if (!scan) {
        return c.json({ error: "Not found" }, 404);
      }
      if (scan.status !== "completed") {
        return c.json({ error: "Scan is not ready to confirm" }, 409);
      }

      const body = await c.req.json();
      const parsed = confirmAiScanRequestSchema.safeParse(body);
      if (!parsed.success) {
        return c.json({ error: "Validation failed", errors: parsed.error.issues }, 422);
      }

      const finalLogEntryIds = Array.isArray(body.finalLogEntryIds)
        ? (body.finalLogEntryIds as string[])
        : [];

      const confirmed = await deps.aiScanStore.confirmScan(
        scan.id,
        user.id,
        parsed.data,
        finalLogEntryIds,
      );
      return c.json({ scan: confirmed });
    })
    .post("/v1/ai-scans/:id/reject", async (c) => {
      const session = await deps.auth.api.getSession({ headers: c.req.raw.headers });
      if (!session?.user) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const user = await deps.profileStore.ensureUserForAuth({
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
      });

      const scan = await deps.aiScanStore.getScan(c.req.param("id"), user.id);
      if (!scan) {
        return c.json({ error: "Not found" }, 404);
      }

      const body = await c.req.json().catch(() => ({}));
      const parsed = rejectAiScanRequestSchema.safeParse(body);
      if (!parsed.success) {
        return c.json({ error: "Validation failed", errors: parsed.error.issues }, 422);
      }

      const rejected = await deps.aiScanStore.rejectScan(scan.id, user.id, parsed.data.reason);
      return c.json({ scan: rejected });
    });
}

export { createMemoryBlobStore };
