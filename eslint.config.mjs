import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: [".next/**", "node_modules/**", "drizzle/**", "next-env.d.ts"] },
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "import/no-default-export": "error",
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/features/*/*"],
              message: "Importer une feature uniquement via son index.ts public (@/features/<nom>).",
            },
          ],
        },
      ],
    },
  },
  {
    // Next.js et les fichiers de config exigent un export par défaut.
    files: ["src/app/**/{page,layout,loading,error,not-found,route}.tsx", "*.config.{ts,mjs}"],
    rules: { "import/no-default-export": "off" },
  },
  {
    files: ["src/core/**", "src/utilities/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/features/*"], message: "core et utilities ne dépendent jamais d'une feature." },
          ],
        },
      ],
    },
  },
);
