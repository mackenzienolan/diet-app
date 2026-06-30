export type AiScanInput = {
  imageUrl: string;
  userId: string;
};

export type AiScanResult = {
  items: Array<{ name: string; confidence: number }>;
  model: string;
};

export async function runAiScan(input: AiScanInput): Promise<AiScanResult> {
  return {
    items: [{ name: "placeholder-food", confidence: 0.5 }],
    model: `mock:${input.userId.slice(0, 8)}`,
  };
}
