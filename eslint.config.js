// eslint.config.js
// Frontend lint: rules that catch real bugs, not style or formatting.

import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";

export default tseslint.config(
  {
    ignores: ["dist/**", "node_modules/**", "build/**", "server/**"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  reactHooks.configs["recommended-latest"],
  {
    files: ["src/**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: globals.browser,
      parserOptions: {
        project: "./tsconfig.json",
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // "warn": most hits are deliberate fire-and-forget invalidateQueries().
      "@typescript-eslint/no-floating-promises": "warn",
      // attributes off: react-hook-form's onSubmit={handleSubmit()} is fine.
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],

      // The only unused check; a `_` prefix marks one as intentional.
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
      "no-unused-vars": "off", // superseded by the TS-aware version above

      // Real bug shapes, not style.
      "no-var": "error",
      "prefer-const": "warn",
      eqeqeq: ["error", "smart"],
      "no-async-promise-executor": "error",
      "no-return-await": "off", // superseded by @typescript-eslint's version
      "@typescript-eslint/return-await": ["error", "in-try-catch"],
      "@typescript-eslint/no-explicit-any": "off", // incremental adoption, not a correctness rule

      // allowEmptyCatch: best-effort storage and DOM calls may throw.
      "no-empty": ["error", { allowEmptyCatch: true }],
    },
  },
  {
    // Build tool configs run in Node and are not part of the app bundle.
    files: ["*.config.{js,ts}"],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    // Runs in the service worker, where `self` is the global.
    files: ["public/*-sw.js"],
    languageOptions: {
      globals: globals.serviceworker,
    },
  },
);
