import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { validateBlobConfig } from "@diet-app/service-ai";

const rootVercel = resolve(import.meta.dir, "../../../vercel.json");
const config = JSON.parse(readFileSync(rootVercel, "utf8")) as {
  builds?: unknown[];
  rewrites?: unknown[];
  routes?: unknown[];
};

if (!config.rewrites && !config.builds && !config.routes) {
  console.error("vercel.json missing expected routing configuration");
  process.exit(1);
}

const blob = validateBlobConfig();
if (!blob.ok) {
  console.error(blob.message);
  process.exit(1);
}

console.log("Vercel configuration validated.");
