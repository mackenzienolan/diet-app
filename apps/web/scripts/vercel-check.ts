import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const rootVercel = resolve(import.meta.dir, "../../../vercel.json");
JSON.parse(readFileSync(rootVercel, "utf8"));
console.log("Web Vercel configuration validated.");
