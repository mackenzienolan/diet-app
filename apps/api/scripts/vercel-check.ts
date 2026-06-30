import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const rootVercel = resolve(import.meta.dir, "../../../vercel.json");
const config = JSON.parse(readFileSync(rootVercel, "utf8")) as {
  builds?: unknown[];
  rewrites?: unknown[];
};

if (!config.rewrites && !config.builds) {
  console.error("vercel.json missing expected routing configuration");
  process.exit(1);
}

console.log("Vercel configuration validated.");
