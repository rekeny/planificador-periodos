// https://docs.expo.dev/guides/using-eslint/
// Order: Expo base, project rules, exceptions, and Prettier last, so it can switch off the style rules
// it handles. The rules apply docs/architecture.md, "Conventions" and "Layers".
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const boundaries = require("eslint-plugin-boundaries");
const i18next = require("eslint-plugin-i18next");
const prettier = require("eslint-config-prettier/flat");

const TEST_FILES = ["**/*.test.ts", "**/*.test.tsx", "tests/**"];
const LAYERS = ["app", "ui", "state", "data", "domain", "i18n"];
const ANY_PACKAGE = { module: { origin: ["external", "core"] } };

const withSubpaths = (names) => names.flatMap((name) => [name, `${name}/**`]);
const onlyPackages = (names) => ({
  module: { origin: "external", source: withSubpaths(names) },
});

// One layer may import another only as the table "Layers" of docs/architecture.md says.
// `types` means type-only imports (`import type`).
const layerPolicy = (from, values, types = []) => ({
  from: { element: { type: from } },
  allow: [
    ...(values.length > 0 ? [{ to: { element: { type: values } } }] : []),
    ...(types.length > 0
      ? [{ to: { element: { type: types } }, dependency: { kind: "type" } }]
      : []),
  ],
});

const boundaryRules = [
  layerPolicy("app", ["ui", "state", "i18n"], ["domain"]),
  layerPolicy("ui", ["state", "i18n"], ["domain"]),
  layerPolicy("state", ["domain", "data"]),
  layerPolicy("data", [], ["domain"]),
  // Packages, per layer (docs/architecture.md, "Layers"). A package also covers its subpaths.
  // domain imports no package; data and i18n only their own; app, ui and state anything except the
  // packages reserved to other layers.
  {
    from: { element: { type: ["app", "ui", "state"] } },
    allow: { to: ANY_PACKAGE },
  },
  {
    from: { element: { type: "data" } },
    allow: { to: onlyPackages(["expo-sqlite", "drizzle-orm"]) },
  },
  {
    from: { element: { type: "i18n" } },
    allow: { to: onlyPackages(["i18next", "react-i18next"]) },
  },
  {
    from: { element: { type: ["app", "ui"] } },
    disallow: { to: onlyPackages(["expo-sqlite", "drizzle-orm"]) },
  },
  {
    from: { element: { type: "state" } },
    disallow: { to: onlyPackages(["react-native"]) },
  },
  // ADR-010: the libraries that draw and read a team's QR code are only for src/ui/.
  {
    from: { element: { type: ["app", "state"] } },
    disallow: {
      to: onlyPackages(["qrcode-generator", "react-native-svg", "expo-camera"]),
    },
    message: "Only src/ui/ may import {{ dependency.source }} (ADR-010)",
  },
  // Tests may import anything they test.
  {
    from: { file: { categories: "test" } },
    allow: { to: { element: { type: LAYERS } } },
  },
  { from: { file: { categories: "test" } }, allow: { to: ANY_PACKAGE } },
  // ... and the helpers under tests/ (generators, such as tests/support/grid-arbitraries.ts).
  {
    from: { file: { categories: "test" } },
    allow: { to: { file: { categories: "test" } } },
  },
];

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      "dist/*",
      "ios/",
      "android/",
      "coverage/",
      "reports/",
      ".stryker-tmp/",
      ".expo/",
      "src/data/migrations/",
      ".claude/worktrees/",
    ],
  },
  {
    // No comment can switch a rule off.
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: "error",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}", "tests/**/*.{ts,tsx}"],
    plugins: { boundaries },
    settings: {
      "boundaries/elements": LAYERS.map((type) => ({
        type,
        pattern: `src/${type}`,
      })),
      "boundaries/files": [{ pattern: TEST_FILES, category: "test" }],
      "import/resolver": { typescript: { project: "./tsconfig.json" } },
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        { default: "disallow", checkAllOrigins: true, policies: boundaryRules },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/explicit-module-boundary-types": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        {
          "ts-expect-error": true,
          "ts-ignore": true,
          "ts-nocheck": true,
          "ts-check": true,
        },
      ],
      "no-console": "error",
      "no-restricted-globals": [
        "error",
        {
          globals: ["fetch", "XMLHttpRequest", "WebSocket", "EventSource"].map(
            (name) => ({
              name,
              message:
                "The app makes no network calls (docs/constitution.md, principle 3).",
            }),
          ),
          // Also catches globalThis.fetch, window.fetch, self.fetch and global.fetch.
          checkGlobalObject: true,
          globalObjects: ["globalThis", "window", "self", "global"],
        },
      ],
      complexity: ["error", 10],
      "max-lines": [
        "error",
        { max: 250, skipBlankLines: true, skipComments: true },
      ],
      "max-lines-per-function": [
        "error",
        { max: 60, skipBlankLines: true, skipComments: true },
      ],
      "max-params": ["error", 4],
      "max-depth": ["error", 3],
      "import/no-default-export": "error",
    },
  },
  {
    // The same 250-line limit for the tests, the scripts and the plugins (T080).
    files: ["tests/**/*.{ts,tsx}", "scripts/**/*.{js,mjs}", "plugins/**/*.js"],
    rules: {
      "max-lines": [
        "error",
        { max: 250, skipBlankLines: true, skipComments: true },
      ],
    },
  },
  {
    // Expo Router requires default exports in routes.
    files: ["src/app/**/*.{ts,tsx}"],
    rules: { "import/no-default-export": "off" },
  },
  {
    files: ["src/app/**/*.tsx", "src/ui/**/*.tsx"],
    plugins: { i18next },
    rules: {
      // jsx-only checks JSX text, text inside {...} and the visible attributes listed here.
      "i18next/no-literal-string": [
        "error",
        {
          mode: "jsx-only",
          "jsx-attributes": {
            include: [
              "accessibilityLabel",
              "accessibilityHint",
              "aria-label",
              "placeholder",
              "title",
              "label",
              "alt",
            ],
          },
        },
      ],
    },
  },
  {
    // `i18n.use(...)` is the documented way to plug react-i18next in; the rule only guesses a typo.
    files: ["src/i18n/index.ts"],
    rules: { "import/no-named-as-default-member": "off" },
  },
  {
    // The types of qrcode-generator say `export = qrcode`, which `import/no-named-as-default` reads
    // as a named export also imported by default. Its exports are not parsed. The first pattern is
    // the one of eslint-config-expo, which this setting replaces.
    settings: {
      "import/ignore": [
        "node_modules[\\\\/]+@?react-native",
        "node_modules[\\\\/]+qrcode-generator",
      ],
    },
  },
  {
    // CommonJS config file: Node provides __dirname.
    files: ["jest.config.js", "jest.stryker.config.js"],
    languageOptions: { globals: { __dirname: "readonly" } },
  },
  {
    files: TEST_FILES,
    rules: {
      "max-lines-per-function": "off",
      "@typescript-eslint/explicit-module-boundary-types": "off",
    },
  },
  prettier,
]);
