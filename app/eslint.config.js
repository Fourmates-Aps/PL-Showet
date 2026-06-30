import globals from "globals";
import pluginJs from "@eslint/js";
import tseslint from "typescript-eslint";
import pluginReact from "eslint-plugin-react";
import eslintPluginPrettierRecommended from "eslint-plugin-prettier/recommended";

/** @type {import('eslint').Linter.Config[]} */
export default [
  { files: ["**/*.{js,mjs,cjs,ts,jsx,tsx}"] },
  { languageOptions: { globals: globals.browser } },
  {
    ignores: [
      "coverage",
      "**/public",
      "**/dist",
      "make.js",
      "pnpm-lock.yaml",
      "pnpm-workspace.yaml",
      "packages/recipes/*.{js,ts}",
      "packages/auth/types/*.{js,ts}",
      "packages/**/src/index.js",
      // "apps/expo-app/metro.config.js",
      // "apps/expo-app/babel.config.js",
    ],
  },
  pluginJs.configs.recommended,
  ...tseslint.configs.recommended,
  pluginReact.configs.flat.recommended,
  eslintPluginPrettierRecommended,
  {
    rules: {
      "react/react-in-jsx-scope": "off",
      "@typescript-eslint/no-require-imports": "off",
      "@typescript-eslint/no-empty-object-type": "off",
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@kaltoft/restyle",
              importNames: ["useTheme", "TextProps"],
              message:
                "Please use the implemented version from `theme` or `@/components`",
            },
            {
              name: "@kaltoft/restyle",
              importNames: ["Text"],
              message: "Please use the implemented version from `@/components`",
            },
            {
              name: "react-native",
              importNames: ["Text"],
              message: "Please use `Text` from `@/components/Text` instead.",
            },
            {
              name: "react-redux",
              importNames: ["useDispatch", "useSelector"],
              message: "Please import from `@/redux` instead.",
            },
            {
              name: "auth",
              message: "Please import from `auth/types` instead.",
            },
          ],
          patterns: [
            {
              group: ["*/supabase/auth/*", "*/supabase/client"],
              message: "Please import from `@/auth` instead.",
            },
            {
              group: ["*/supabase/storage/*"],
              message: "Please import from `@/storage` instead.",
            },
          ],
        },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          caughtErrorsIgnorePattern: "^_",
          argsIgnorePattern: "^_",
          destructuredArrayIgnorePattern: "^_",
        },
      ],
    },
  },
];
