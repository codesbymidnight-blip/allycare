import tseslint from "typescript-eslint";

/**
 * AP Care — Flat ESLint Configuration
 * Enforces TypeScript strict hygiene AND ADR-001 modular-monolith boundaries:
 *  - domain/* layers MUST stay pure (no NestJS, Fastify, Drizzle, Redis, HTTP)
 *  - modules/* MUST NOT import another module's infrastructure/* directly
 *  - m09-finance MUST NOT import m08-results (outcome-independent pricing!)
 */
export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/.next/**",
      "**/coverage/**",
      "**/next-env.d.ts",
      "source-materials/**",
      "docs/**",
      ".agents/**",
      "references/**"
    ]
  },
  ...tseslint.configs.recommended,
  {
    files: ["**/*.ts", "**/*.tsx", "**/*.mts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }]
    }
  },
  {
    // NestJS emitDecoratorMetadata requires runtime value imports for DI constructor classes.
    files: [
      "apps/api/src/**/*.controller.ts",
      "apps/api/src/**/*.service.ts",
      "apps/api/src/**/*.repository.ts",
      "apps/api/src/**/*.guard.ts"
    ],
    rules: {
      "@typescript-eslint/consistent-type-imports": "off"
    }
  },
  {
    files: ["apps/api/src/modules/*/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@nestjs/*", "fastify", "fastify/*", "drizzle-orm", "drizzle-orm/*", "ioredis", "bullmq", "pg", "@ap-care/db", "@ap-care/db/*"],
              message: "Domain layer MUST stay pure (zero framework, DB, or queue imports — ARC-005)."
            }
          ]
        }
      ]
    }
  },
  {
    files: ["apps/api/src/modules/m09-finance/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/m08-results/**", "**/m08-results"],
              message: "NON-NEGOTIABLE: m09-finance MUST NEVER import m08-results (outcome-independent economics — Rule 11)."
            }
          ]
        }
      ]
    }
  },
  {
    files: ["apps/api/src/modules/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["../*/infrastructure/*", "../../*/infrastructure/*"],
              message: "Cross-module infrastructure imports forbidden — use public *.facade.ts only (ARC-005)."
            }
          ]
        }
      ]
    }
  }
);
