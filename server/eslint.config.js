// eslint.config.js
// Correctness-only lint; tsconfig.eslint.json (checkJs off) supplies type info.

"use strict";

const js = require("@eslint/js");
const tseslint = require("typescript-eslint");
const nodePlugin = require("eslint-plugin-n");
const globals = require("globals");

module.exports = tseslint.config(
  {
    ignores: ["node_modules/**", "coverage/**"],
  },
  js.configs.recommended,
  {
    files: ["*.config.js"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["src/**/*.js", "scripts/**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "commonjs",
      globals: globals.node,
      parser: tseslint.parser,
      parserOptions: {
        project: "./tsconfig.eslint.json",
        tsconfigRootDir: __dirname,
      },
    },
    plugins: {
      "@typescript-eslint": tseslint.plugin,
      n: nodePlugin,
    },
    rules: {
      // Real bugs hit here: unawaited Mongoose/queue calls with lost rejections.
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",

      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
      "no-unused-vars": "off", // superseded by the TS-aware version above

      "no-var": "error",
      "prefer-const": "warn",
      eqeqeq: ["error", "smart"],
      "no-async-promise-executor": "error",
      // Warn: audited hits were local vars or TTL caches, none real races.
      "require-atomic-updates": "warn",
      "no-return-await": "off",
      "@typescript-eslint/return-await": ["error", "in-try-catch"],
      "@typescript-eslint/no-explicit-any": "off",
      "no-empty": ["error", { allowEmptyCatch: true }],

      // builtinGlobals off: requires like `crypto` shadow lib globals by design.
      "no-redeclare": ["error", { builtinGlobals: false }],

      // eslint-plugin-n: Node-specific correctness (bad requires, API versions).
      "n/no-missing-require": "error",
      "n/no-extraneous-require": "error",
      "n/no-unpublished-require": "off", // scripts/ and dev tooling routinely require devDependencies
      "n/no-process-exit": "off", // used deliberately in scripts/ and worker bootstraps
    },
  },
  {
    // node:test, not Mocha: globals.mocha's `test` would clash with require.
    files: ["**/*.test.js"],
    rules: {
      // Warn: top-level test() promises go unawaited, real ones should surface.
      "@typescript-eslint/no-floating-promises": "warn",
      // Test fixtures build throwaway mocks/promises that misuse shapes.
      "@typescript-eslint/no-misused-promises": "warn",
    },
  },
);
