import eslintConfig from "@diet-app/config/eslint";

export default [
  ...eslintConfig,
  {
    ignores: ["babel.config.js"],
  },
];
