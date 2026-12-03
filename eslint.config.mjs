import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // `n8n/` es código para el flujo de n8n, no código de la app: se pega
    // en nodos "Code" y usa CommonJS a propósito (`require('crypto')`).
    // Se versiona y se testea desde el repo (D10), pero no lo compila Next.
    "n8n/**",
  ]),
]);

export default eslintConfig;
