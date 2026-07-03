import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { generateObject } from "ai";
import type { AiScanCostMetadata } from "@diet-app/domain";
import type { MealPhotoAnalysisInput, MealPhotoProvider, MealPhotoProviderOutput } from "../validation";
import { buildProviderResultSchema, parseProviderJson } from "../validation";

const DEFAULT_MODEL = "google/gemini-2.0-flash-001";
const INPUT_COST_PER_MILLION = 0.1;
const OUTPUT_COST_PER_MILLION = 0.4;

export type OpenRouterProviderOptions = {
  apiKey?: string;
  model?: string;
};

export function createOpenRouterMealPhotoProvider(
  options: OpenRouterProviderOptions = {},
): MealPhotoProvider {
  const apiKey = options.apiKey ?? process.env.OPENROUTER_API_KEY;
  const modelName = options.model ?? process.env.AI_SCAN_MODEL ?? DEFAULT_MODEL;

  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is required for OpenRouter provider");
  }

  const openrouter = createOpenRouter({ apiKey });

  return {
    providerName: "openrouter",
    modelName,

    async analyzeMealPhoto(input: MealPhotoAnalysisInput): Promise<MealPhotoProviderOutput> {
      const response = await generateObject({
        model: openrouter(modelName),
        schema: buildProviderResultSchema(),
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Analyze this meal photo. Return estimated foods with serving quantity, unit, macros, confidence (high|medium|low), and uncertainty notes for low confidence. Never omit confidence.",
              },
              { type: "image", image: new URL(input.imageUrl) },
            ],
          },
        ],
      });

      const result = parseProviderJson(response.object);
      return {
        result,
        usage: {
          inputTokens: response.usage?.inputTokens,
          outputTokens: response.usage?.outputTokens,
          imageUnits: 1,
        },
      };
    },

    estimateCost(
      _input: MealPhotoAnalysisInput,
      output: MealPhotoProviderOutput,
    ): AiScanCostMetadata {
      const inputTokens = output.usage?.inputTokens ?? 0;
      const outputTokens = output.usage?.outputTokens ?? 0;
      const estimatedCostUsd =
        (inputTokens / 1_000_000) * INPUT_COST_PER_MILLION +
        (outputTokens / 1_000_000) * OUTPUT_COST_PER_MILLION;

      return {
        provider: "openrouter",
        model: modelName,
        inputTokens,
        outputTokens,
        imageUnits: output.usage?.imageUnits ?? 1,
        estimatedCostUsd: Number(estimatedCostUsd.toFixed(6)),
      };
    },
  };
}
