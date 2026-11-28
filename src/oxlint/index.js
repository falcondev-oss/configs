// @ts-check
/** @import { OxlintConfig, OxlintOverride } from 'oxlint' */

const JS_FILES = ['**/*.{js,jsx,mjs,cjs}']
const TS_FILES = ['**/*.{ts,tsx,mts,cts}']
const TEST_FILES = [
  '**/*.{test,spec}.{js,jsx,ts,tsx,mjs,cjs,mts,cts}',
  '**/__tests__/**',
  '**/tests/**',
]
const CONFIG_FILES = ['**/*.config.{js,ts,mjs,cjs,mts,cts}', '**/*.cjs', '**/*.cts']

/**
 * @param {string} specifier
 * @returns {string}
 */
const resolve = (specifier) => import.meta.resolve(specifier)

/**
 * Strictest combination of the falconDev app configs and `@cloudflare/oxlint-config`.
 * Pass `env` explicitly next to `extends`: oxlint reads it from the root config only.
 * @satisfies {OxlintConfig}
 */
export const base = {
  plugins: [
    'eslint',
    'typescript',
    'unicorn',
    'oxc',
    'import',
    'promise',
    'node',
    'vitest',
    'jsdoc',
  ],
  jsPlugins: [
    { name: 'anti-slop', specifier: resolve('./plugins/anti-slop/index.js') },
    { name: 'falcondev', specifier: resolve('./plugins/falcondev/index.js') },
    { name: '@nkzw', specifier: resolve('@nkzw/eslint-plugin') },
  ],
  categories: {
    correctness: 'error',
    perf: 'error',
    suspicious: 'error',
    pedantic: 'error',
    style: 'error',
  },
  options: {
    typeAware: true,
    reportUnusedDisableDirectives: 'error',
  },
  env: {
    builtin: true,
    es2024: true,
    node: true,
    browser: true,
  },
  rules: {
    // Rules outside the enabled categories.
    '@nkzw/no-instanceof': 'error',
    'anti-slop/no-array-filter-map': 'error',
    'anti-slop/no-reduce-accumulator-copy': 'error',
    'falcondev/no-comments': 'error',
    'falcondev/no-single-use-helper': 'error',
    'falcondev/require-disable-reason': 'error',
    'anti-slop/no-chained-type-assertions': 'error',
    'anti-slop/no-conditional-empty-object-spread': 'error',
    'anti-slop/no-em-dash': 'error',
    'anti-slop/no-known-value-widening': 'error',
    'anti-slop/no-module-mocking': 'error',
    'anti-slop/no-object-parameters': 'error',
    'anti-slop/no-reflect-apply': 'error',
    'anti-slop/no-reflect-get': 'error',
    'anti-slop/no-runtime-typeof': 'error',
    'anti-slop/no-shape-in-symbol-names': 'error',
    'anti-slop/no-unknown-parameters': 'error',
    'anti-slop/no-unknown-returns': 'error',
    'anti-slop/no-unknown-type-aliases': 'error',
    'anti-slop/no-unsafe-dictionary-type': 'error',
    'anti-slop/no-widen-then-assert': 'error',
    'anti-slop/require-safety-comment-for-type-assertion': 'error',
    'import/export': 'error',
    'import/no-cycle': 'error',
    'no-console': 'error',
    'no-empty': 'error',
    'no-param-reassign': ['error', { props: false }],
    'no-regex-spaces': 'error',
    'no-undef': 'error',
    'no-useless-assignment': 'error',
    'no-var': 'error',
    'node/handle-callback-err': ['error', '^(err|error)$'],
    'oxc/bad-bitwise-operator': 'error',
    'promise/no-return-in-finally': 'error',
    'typescript/no-empty-object-type': 'error',
    'typescript/no-explicit-any': 'error',
    'typescript/no-import-type-side-effects': 'error',
    'typescript/no-non-null-assertion': 'error',
    'typescript/no-require-imports': 'error',
    'typescript/use-unknown-in-catch-callback-variable': 'error',
    'unicorn/no-abusive-eslint-disable': 'error',
    'unicorn/no-array-reduce': ['error', { allowSimpleOperations: true }],
    'unicorn/no-magic-array-flat-depth': 'error',
    'unicorn/prefer-module': 'error',
    'unicorn/prefer-node-protocol': 'error',
    'unicorn/prefer-number-properties': 'error',

    // Category rules with options.
    'import/consistent-type-specifier-style': ['error', 'prefer-top-level'],
    'new-cap': ['error', { capIsNew: false }],
    'no-unused-vars': [
      'error',
      {
        args: 'after-used',
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        fix: { imports: 'safe-fix', variables: 'off' },
      },
    ],
    'no-warning-comments': ['error', { terms: ['@nocommit'] }],
    'one-var': ['error', { initialized: 'never' }],
    'sort-imports': ['error', { ignoreDeclarationSort: true, ignoreCase: true }],
    'typescript/array-type': ['error', { default: 'generic' }],
    'typescript/consistent-type-imports': ['error', { fixStyle: 'separate-type-imports' }],
    'typescript/method-signature-style': ['error', 'property'],
    'typescript/no-confusing-void-expression': [
      'error',
      { ignoreArrowShorthand: true, ignoreVoidOperator: true },
    ],
    'typescript/restrict-template-expressions': ['error', { allowNullish: false }],
    'typescript/return-await': ['error', 'in-try-catch'],
    'unicorn/catch-error-name': ['error', { name: 'err' }],
    'unicorn/no-array-reverse': ['error', { allowExpressionStatement: true }],
    'unicorn/no-array-sort': ['error', { allowExpressionStatement: true }],
    'unicorn/no-useless-undefined': [
      'error',
      { checkArguments: false, checkArrowFunctionBody: false },
    ],
    'vitest/consistent-test-it': ['error', { fn: 'test' }],
    'yoda': ['error', 'never', { exceptRange: true }],

    // Formatting belongs to the formatter.
    'arrow-body-style': 'off',
    'func-style': 'off',
    'import/newline-after-import': 'off',
    'unicorn/number-literal-case': 'off',
    'vitest/padding-around-test-blocks': 'off',

    // Broken autofix or false positives on valid code.
    'typescript/no-redundant-type-constituents': 'off', // autofix narrows `unknown | [unknown, ...unknown[]]`
    'typescript/no-unnecessary-type-arguments': 'off', // autofix changes `DateTime<true>` to `DateTime<boolean>`
    'typescript/no-useless-empty-export': 'off', // autofix drops the export that activates global augmentations
    'unicorn/require-module-specifiers': 'off', // autofix drops the export that activates `declare global`
    'typescript/no-extraneous-class': 'off', // autofix produces invalid code
    'vitest/prefer-called-with': 'off', // autofix turns any call into a no-argument call
    'typescript/no-unnecessary-type-parameters': 'off', // false positives on generic helpers
    'unicorn/throw-new-error': 'off', // flags `Schema.TaggedError<E>()(...)` factory calls
    'unicorn/prefer-spread': 'off', // flags `.concat()` on builders that are not arrays
    'unicorn/no-array-method-this-argument': 'off', // flags data-first `(data, fn)` signatures
    'unicorn/prefer-number-coercion': 'off', // contradicts `radix` by replacing `parseInt(x, 10)` with `Number(x)`
    'import/namespace': 'off', // cannot see through re-export layers
    'import/no-named-as-default': 'off', // flags every default export that shares a named one
    'import/no-named-as-default-member': 'off', // flags every CommonJS default with named exports
    'import/no-unassigned-import': 'off', // polyfills and CSS are imported for their side effect
    'promise/always-return': 'off', // a `.then` for a side effect returns nothing

    // Covered by TypeScript or another rule.
    'no-duplicate-imports': 'off', // `import/no-duplicates` covers it and is fixable
    'typescript/ban-types': 'off', // superseded by `no-unsafe-function-type` and `no-wrapper-object-types`
    'typescript/consistent-return': 'off', // return type inference covers it
    'no-inner-declarations': 'off', // block-scoped functions are valid since ES2015
    'typescript/no-empty-interface': 'off', // empty interfaces merge declarations
    'typescript/prefer-readonly-parameter-types': 'off',
    'typescript/strict-boolean-expressions': 'off',
    'typescript/require-await': 'off',
    'require-await': 'off',

    // Style preferences that no source enforces.
    'capitalized-comments': 'off',
    'func-names': 'off',
    'id-length': 'off',
    'import/exports-last': 'off',
    'import/group-exports': 'off',
    'import/max-dependencies': 'off',
    'import/no-named-export': 'off',
    'import/no-nodejs-modules': 'off',
    'import/prefer-default-export': 'off',
    'init-declarations': 'off',
    'jsdoc/check-tag-names': 'off',
    'jsdoc/require-param': 'off',
    'jsdoc/require-param-description': 'off',
    'jsdoc/require-param-type': 'off',
    'jsdoc/require-returns': 'off',
    'jsdoc/require-returns-type': 'off',
    'jsdoc/require-yields': 'off',
    'max-classes-per-file': 'off',
    'max-depth': 'off',
    'max-lines': 'off',
    'max-lines-per-function': 'off',
    'max-params': 'off',
    'max-statements': 'off',
    'no-await-in-loop': 'off',
    'no-continue': 'off',
    'no-implicit-coercion': 'off',
    'no-inline-comments': 'off',
    'no-lonely-if': 'off',
    'no-magic-numbers': 'off',
    'no-nested-ternary': 'off',
    'no-shadow': 'off',
    'no-ternary': 'off',
    'no-underscore-dangle': 'off',
    'node/callback-return': 'off',
    'node/global-require': 'off',
    'node/no-sync': 'off',
    'prefer-destructuring': 'off',
    'prefer-named-capture-group': 'off',
    'promise/avoid-new': 'off',
    'promise/no-nesting': 'off',
    'promise/prefer-await-to-callbacks': 'off',
    'promise/prefer-await-to-then': 'off',
    'promise/prefer-catch': 'off',
    'require-unicode-regexp': 'off',
    'sort-keys': 'off',
    'sort-vars': 'off',
    'typescript/consistent-generic-constructors': 'off',
    'typescript/consistent-indexed-object-style': 'off',
    'typescript/consistent-type-definitions': 'off',
    'typescript/no-inferrable-types': 'off',
    'typescript/parameter-properties': 'off',
    'typescript/prefer-readonly': 'off',
    'unicorn/custom-error-definition': 'off',
    'unicorn/filename-case': 'off',
    'unicorn/max-nested-calls': 'off',
    'unicorn/no-array-callback-reference': 'off',
    'unicorn/no-nested-ternary': 'off',
    'unicorn/no-null': 'off',
    'unicorn/prefer-global-this': 'off',
    'unicorn/prefer-ternary': 'off',
    'vitest/max-expects': 'off',
    'vitest/no-conditional-expect': 'off',
    'vitest/no-conditional-in-test': 'off',
    'vitest/no-hooks': 'off',
    'vitest/no-importing-vitest-globals': 'off',
    'vitest/prefer-called-exactly-once-with': 'off',
    'vitest/prefer-called-once': 'off',
    'vitest/prefer-called-times': 'off',
    'vitest/prefer-describe-function-title': 'off',
    'vitest/prefer-expect-assertions': 'off',
    'vitest/prefer-expect-resolves': 'off',
    'vitest/prefer-expect-type-of': 'off',
    'vitest/prefer-import-in-mock': 'off',
    'vitest/prefer-strict-boolean-matchers': 'off',
    'vitest/prefer-strict-equal': 'off',
    'vitest/prefer-to-be': 'off',
    'vitest/prefer-to-be-falsy': 'off',
    'vitest/prefer-to-be-truthy': 'off',
    'vitest/require-hook': 'off',
    'vitest/require-mock-type-parameters': 'off',
    'vitest/require-to-throw-message': 'off',
    'vitest/require-top-level-describe': 'off',
    'vitest/warn-todo': 'off',
  },
  overrides: [
    {
      // TypeScript reports these itself.
      files: TS_FILES,
      rules: {
        'constructor-super': 'off',
        'getter-return': 'off',
        'no-class-assign': 'off',
        'no-const-assign': 'off',
        'no-dupe-class-members': 'off',
        'no-dupe-keys': 'off',
        'no-func-assign': 'off',
        'no-import-assign': 'off',
        'no-new-native-nonconstructor': 'off',
        'no-obj-calls': 'off',
        'no-redeclare': 'off',
        'no-setter-return': 'off',
        'no-this-before-super': 'off',
        'no-throw-literal': 'off', // `typescript/only-throw-error` checks the thrown type
        'no-undef': 'off',
        'no-unreachable': 'off',
        'no-unsafe-negation': 'off',
        'no-with': 'off',
      },
    },
    {
      // Plain JavaScript has no types to check values against.
      files: JS_FILES,
      rules: {
        'falcondev/no-comments': 'off', // JSDoc comments carry the types in JavaScript
        'import/no-anonymous-default-export': 'off',
        'typescript/no-unsafe-argument': 'off',
        'typescript/no-unsafe-assignment': 'off',
        'typescript/no-unsafe-call': 'off',
        'typescript/no-unsafe-member-access': 'off',
        'typescript/no-unsafe-return': 'off',
      },
    },
    {
      files: CONFIG_FILES,
      rules: {
        'import/no-anonymous-default-export': 'off',
        'typescript/no-require-imports': 'off',
        'unicorn/prefer-module': 'off',
      },
    },
    {
      // Lint configs explain each rule they turn off.
      files: ['**/oxlint.config.{js,ts,mjs,mts}', '**/vite.config.{js,ts,mjs,mts}'],
      rules: { 'falcondev/no-comments': 'off' },
    },
    {
      files: TEST_FILES,
      rules: { 'typescript/no-non-null-assertion': 'off' },
    },
  ],
}

/**
 * @param {OxlintOverride} override
 * @param {OxlintOverride[]} [rest]
 * @returns {OxlintConfig}
 */
const preset = (override, rest = []) => ({ overrides: [override, ...rest] })

/**
 * Vue TSX components.
 * @param {string[]} [files]
 */
export function vue(files = ['**/*.tsx']) {
  return preset({
    files,
    rules: {
      'falcondev/no-computed-jsx-slot-children': 'error',
      'falcondev/no-empty-jsx-fragment': 'error',
      'falcondev/no-slots-in-computed': 'error',
      'typescript/no-unnecessary-type-assertion': 'off', // autofix strips assertions that Vue TSX needs
      'typescript/no-empty-object-type': 'off', // `{}` types components without props
      'unicorn/consistent-function-scoping': 'off', // flags render helpers inside `setup`
    },
  })
}

/**
 * React and React Native components and hooks.
 * @param {string[]} [files]
 */
export function react(files = ['**/*.{jsx,tsx}']) {
  return preset({
    files,
    plugins: ['react', 'jsx-a11y'],
    rules: {
      '@nkzw/require-use-effect-arguments': 'error',
      'falcondev/no-module-let-write-in-react': 'error',
      'react/button-has-type': 'error',
      'react/no-unknown-property': 'error',
      'react/require-render-return': 'error',
      'react/unsupported-syntax': 'error',

      // Style preferences that no source enforces.
      'react/function-component-definition': 'off',
      'react/jsx-max-depth': 'off',
      'react/jsx-props-no-spreading': 'off',
      'react/react-in-jsx-scope': 'off', // the automatic JSX runtime needs no import
    },
  })
}

/**
 * React Native code. Combine with `react`.
 * @param {string[]} [files]
 */
export function reactNative(files = ['**/*.{js,jsx,ts,tsx}']) {
  return preset({
    files,
    env: { browser: false },
    rules: {
      'no-restricted-globals': [
        'error',
        {
          name: 'crypto',
          message:
            'Hermes has no `crypto` global. Import `randomUUID` or `getRandomValues` from `expo-crypto`.',
        },
      ],
      'typescript/unbound-method': 'off', // misreads `Namespace.Component` JSX as a detached method
      'unicorn/require-post-message-target-origin': 'off', // `ReactNativeWebView.postMessage` takes no origin
    },
  })
}

/**
 * Code written with Effect.
 * @param {string[]} [files]
 */
export function effect(files = TS_FILES) {
  return preset(
    {
      files,
      jsPlugins: [
        { name: 'anti-slop-effect', specifier: resolve('./plugins/anti-slop-effect/index.js') },
      ],
      rules: {
        'anti-slop-effect/no-service-constructor-imports': 'error',
        'falcondev/no-raw-time-read': 'error',
        'falcondev/prefer-effect': 'error',
      },
    },
    [
      {
        files: TEST_FILES,
        rules: {
          'anti-slop-effect/no-service-constructor-imports': 'off',
          'falcondev/no-raw-time-read': 'off',
          'falcondev/prefer-effect': 'off',
        },
      },
    ],
  )
}

/**
 * TanStack Query.
 * @param {string[]} [files]
 */
export function tanstackQuery(files = ['**/*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}']) {
  return preset({
    files,
    jsPlugins: [{ name: '@tanstack/query', specifier: resolve('@tanstack/eslint-plugin-query') }],
    rules: {
      '@tanstack/query/exhaustive-deps': 'error',
      '@tanstack/query/infinite-query-property-order': 'error',
      '@tanstack/query/mutation-property-order': 'error',
      '@tanstack/query/no-rest-destructuring': 'error',
      '@tanstack/query/no-unstable-deps': 'error',
      '@tanstack/query/no-void-query-fn': 'error',
      '@tanstack/query/stable-query-client': 'error',
    },
  })
}

/**
 * Playwright end-to-end tests.
 * @param {string[]} [files]
 */
export function playwright(files = ['**/e2e/**', '**/*.e2e.{js,ts}']) {
  return preset({
    files,
    jsPlugins: [{ name: 'playwright', specifier: resolve('eslint-plugin-playwright') }],
    rules: {
      'falcondev/e2e-literal-locator-name': 'error',
      'falcondev/e2e-quarantine-issue': 'error',
      'playwright/no-nth-methods': 'error',
      'playwright/no-raw-locators': 'error',
      'playwright/prefer-native-locators': 'error',
      'no-empty-pattern': 'off', // fixtures without dependencies take `{}`
      'vitest/consistent-test-filename': 'off',
      'vitest/prefer-importing-vitest-globals': 'off', // rewrites Playwright's `test` and `expect`
    },
  })
}

export default base
