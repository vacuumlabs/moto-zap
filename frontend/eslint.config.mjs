import { defineConfig, globalIgnores } from "eslint/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import eslint from "@eslint/js";
import tseslint from "typescript-eslint";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(
    globalIgnores(["dist/**", "node_modules/**", "*.config.js", "*.config.ts", "*.config.mjs"]),
    eslint.configs.recommended,
    {
        files: ["src/**/*.ts", "src/**/*.tsx"],
        extends: [
            ...tseslint.configs.recommended,
            // Omit recommendedTypeChecked: frontend consumes common workspace types that ESLint's parser may not resolve
        ],
        languageOptions: {
            parserOptions: { project: true, tsconfigRootDir: __dirname },
            globals: {
                console: "readonly",
                process: "readonly",
                Buffer: "readonly",
                __dirname: "readonly",
                __filename: "readonly",
                module: "readonly",
                require: "readonly",
                exports: "writable",
            },
        },
        rules: {
            "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
            "@typescript-eslint/explicit-function-return-type": "warn",
            "@typescript-eslint/no-explicit-any": "error",
            "@typescript-eslint/no-floating-promises": "error",
            "@typescript-eslint/await-thenable": "error",
            "@typescript-eslint/no-misused-promises": "error",
            "prefer-const": "error",
            "no-var": "error",
            eqeqeq: ["error", "always"],
        },
    }
);
