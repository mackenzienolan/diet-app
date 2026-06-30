import type { Config } from "tailwindcss";
import shared from "@diet-app/config/tailwind";

const config: Config = {
  ...shared,
  content: ["./src/**/*.{ts,tsx}"],
};

export default config;
