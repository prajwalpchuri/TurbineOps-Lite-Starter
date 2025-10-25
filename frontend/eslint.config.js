import vue from "eslint-plugin-vue"
import typescriptEslint from "@typescript-eslint/eslint-plugin"
import typescriptParser from "@typescript-eslint/parser"
import vueParser from "vue-eslint-parser"
import alignAssignments from "eslint-plugin-align-assignments"
import js from "@eslint/js"

export default [
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/build/**",
      "**/.git/**",
      "**/coverage/**",
      "vite.config.ts"
    ]
  },

  js.configs.recommended,

  ...vue.configs["flat/essential"],

  {
    files  : ["**/*.{js,mjs,cjs,ts}"],
    plugins: {
      "align-assignments" : alignAssignments,
      "@typescript-eslint": typescriptEslint
    },
    languageOptions: {
      parser       : typescriptParser,
      parserOptions: {
        ecmaVersion: "latest",
        sourceType : "module"
      },
      globals: {
        node      : true,
        process   : true,
        require   : true,
        module    : true,
        __dirname : true,
        __filename: true,
        Cookies   : true
      }
    },
    rules: {
      "vue/multi-word-component-names"     : "off",
      "quotes"                             : [2, "double"],
      "align-assignments/align-assignments": 2,
      "key-spacing"                        : [2, {
        align: "colon"
      }],
      "comma-dangle"                      : [2, "never"],
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars" : ["warn", {
        argsIgnorePattern        : "^_",
        varsIgnorePattern        : "^_",
        caughtErrorsIgnorePattern: "^_"
      }],
      "no-unused-vars": ["warn", {
        argsIgnorePattern        : "^_",
        varsIgnorePattern        : "^_",
        caughtErrorsIgnorePattern: "^_"
      }],
      "@typescript-eslint/no-unused-expressions": "off",
      "no-undef"                                : "off"
    }
  },

  {
    files          : ["**/*.vue"],
    languageOptions: {
      parser       : vueParser,
      parserOptions: {
        parser             : typescriptParser,
        ecmaVersion        : "latest",
        sourceType         : "module",
        extraFileExtensions: [".vue"]
      }
    },
    plugins: {
      "align-assignments" : alignAssignments,
      "@typescript-eslint": typescriptEslint,
      "vue"               : vue
    },
    rules: {
      "vue/multi-word-component-names"     : "off",
      "quotes"                             : [2, "double"],
      "align-assignments/align-assignments": 2,
      "key-spacing"                        : [2, {
        align: "colon"
      }],
      "comma-dangle"                      : [2, "never"],
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars" : ["warn", {
        argsIgnorePattern        : "^_",
        varsIgnorePattern        : "^_",
        caughtErrorsIgnorePattern: "^_"
      }],
      "no-unused-vars": ["warn", {
        argsIgnorePattern        : "^_",
        varsIgnorePattern        : "^_",
        caughtErrorsIgnorePattern: "^_"
      }],
      "@typescript-eslint/no-unused-expressions": "off",
      "no-undef"                                : "off"
    }
  }
]

