import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";
import { defineConfig, globalIgnores } from "eslint/config";

const adminOnlyImports = [
  'antd', 'antd/*', '@ant-design/*', 'sonner',
  '@/features/admin/*', '@/features/admin/**',
  '@/features/admin/AdminUIProvider', '@/features/admin/AdminUIProvider.*',
  '@/features/admin/AdminTheme', '@/features/admin/AdminTheme.*',
  '@/features/admin/notifications/*', '@/features/admin/notifications/**',
  '**/AdminUIProvider', '**/AdminUIProvider.*',
  '**/AdminTheme', '**/AdminTheme.*',
  '**/admin/notifications/*', '**/admin/notifications/**',
];

export default defineConfig([
  globalIgnores(["dist/**", ".playwright-cli/**"]),

  {
    files: ["**/*.{js,jsx,ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: "latest",
      globals: globals.browser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
        sourceType: "module",
      },
    },
  },

  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          varsIgnorePattern: "^[A-Z_]",
          argsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },

  {
    files: ["src/router/**/*.ts", "src/router/**/*.tsx"],
    rules: {
      "react-refresh/only-export-components": "off",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/features/admin/**"],
    rules: { "no-restricted-imports": ["error", { patterns: adminOnlyImports }] },
  },
]);
