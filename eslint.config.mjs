import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
    ...nextVitals,
    ...nextTypescript,
    {
        rules: {
            "react-hooks/set-state-in-effect": "off",
        },
    },
    {
        files: ["scripts/**/*.{js,mjs}"],
        rules: {
            "@next/next/no-assign-module-variable": "off",
            "@typescript-eslint/no-require-imports": "off",
            "@typescript-eslint/no-unused-vars": "off",
        },
    },
    globalIgnores([".next/**", "out/**", "build/**", "legacy/**", "next-env.d.ts"]),
]);
