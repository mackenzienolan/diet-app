/**
 * Dev-only logger. Do not log food diaries, health inputs, or auth tokens.
 * Use __DEV__ guard so production builds omit verbose output.
 */
export function devLog(message: string, context?: Record<string, unknown>): void {
  if (typeof __DEV__ !== "undefined" && __DEV__) {
    const safeContext = context ? sanitizeContext(context) : undefined;
    console.info(`[diet-app] ${message}`, safeContext ?? "");
  }
}

function sanitizeContext(context: Record<string, unknown>): Record<string, unknown> {
  const blocked = new Set(["token", "password", "diary", "foodLog", "health"]);
  return Object.fromEntries(
    Object.entries(context).filter(([key]) => !blocked.has(key.toLowerCase())),
  );
}
