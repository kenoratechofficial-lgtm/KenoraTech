import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname
});

const eslintConfig = [
  {
    ignores: ["**/.next/**", "**/.next-build/**", "**/node_modules/**", "**/next-env.d.ts"]
  },
  ...compat.extends("next/core-web-vitals"),
  { settings: { next: { rootDir: resolve(__dirname, "client") } } },
  {
    files: ["server/src/**/*.ts", "shared/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{ group: ["@/*", "**/client/**"], message: "Keep frontend imports in client/. Use shared/ for common types and helpers." }]
      }]
    }
  }
];

export default eslintConfig;
