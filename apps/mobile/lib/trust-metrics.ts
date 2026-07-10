const memory = new Map<string, string>();

const FIRST_FOOD_KEY = "analytics:first_food_logged";
const TRUST_SURVEY_KEY = "analytics:trust_survey_answered";
const FOOD_LOG_COUNT_KEY = "analytics:food_log_count";

async function getPref(key: string): Promise<string | null> {
  return memory.get(key) ?? null;
}

async function setPref(key: string, value: string): Promise<void> {
  memory.set(key, value);
}

export async function markFoodLoggedForTrustMetrics(): Promise<{
  isFirst: boolean;
  logCount: number;
}> {
  const existing = await getPref(FIRST_FOOD_KEY);
  const countRaw = await getPref(FOOD_LOG_COUNT_KEY);
  const logCount = Number(countRaw ?? "0") + 1;
  await setPref(FOOD_LOG_COUNT_KEY, String(logCount));
  if (!existing) {
    await setPref(FIRST_FOOD_KEY, new Date().toISOString());
    return { isFirst: true, logCount };
  }
  return { isFirst: false, logCount };
}

export async function shouldShowTrustSurvey(minLogs = 5): Promise<boolean> {
  const answered = await getPref(TRUST_SURVEY_KEY);
  if (answered) return false;
  const countRaw = await getPref(FOOD_LOG_COUNT_KEY);
  return Number(countRaw ?? "0") >= minLogs;
}

export async function markTrustSurveyAnswered(): Promise<void> {
  await setPref(TRUST_SURVEY_KEY, new Date().toISOString());
}

export function resetTrustMetricPrefsForTests() {
  memory.clear();
}
