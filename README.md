# Configs for various tools and packages

[![npm](https://img.shields.io/npm/v/%40falcondev-oss/configs)](https://npmjs.com/package/@falcondev-oss/configs)

## Cool people and projects

- [antfu's eslint config](https://github.com/antfu/eslint-config)
- [DrJume](https://github.com/DrJume)

## Install

Each tool section below lists what to install with it. The ESLint and Prettier dependencies are optional peers, so projects that only use oxlint, oxfmt or fallow do not install them.

```bash
pnpm i -D lint-staged @commitlint/cli @falcondev-oss/configs
```

## Config

### ESLint

```bash
pnpm i -D eslint typescript-eslint @antfu/eslint-config @eslint/compat @nuxt/eslint-config @shopify/eslint-plugin eslint-config-prettier eslint-plugin-compat eslint-plugin-github eslint-plugin-unicorn local-pkg
# with `expo: true`
pnpm i -D @eslint-react/eslint-plugin eslint-plugin-react-refresh
```

**`eslint.config.js`:**

```js
// @ts-check
import eslintConfig from '@falcondev-oss/configs/eslint'

export default eslintConfig({
  nuxt: true,
  tsconfigPath: './tsconfig.json',
}).append({
  ignores: [],
})
```

#### `eslint-plugin-compat` Target Browsers

Browser targets are configured using [browserslist](https://github.com/browserslist/browserslist). You can configure browser targets in your `package.json`:

##### `package.json`

```jsonc
{
  // ...
  "browserslist": [
    "> 0.5% in DE, last 3 versions, Firefox ESR, not dead and fully supports es6-module",
    "maintained node versions",
  ],
}
```

If no configuration is found, browserslist [defaults to](https://github.com/browserslist/browserslist#queries) `"> 0.5%, last 2 versions, Firefox ESR, not dead"`.

See [browserslist/browserslist](https://github.com/browserslist/browserslist) for more details.

### Oxlint

Extends [`@nkzw/oxlint-config`](https://github.com/nkzw-tech/oxlint-config) and makes it stricter with the falconDev app configs and [`@cloudflare/oxlint-config`](https://github.com/cloudflare/oxlint-config): where they disagree, the stricter setting wins. It enables the correctness, perf, suspicious, pedantic and style categories, the type-aware rules, nkzw's `quality` plugin and the `anti-slop` and `falcondev` plugins. nkzw's React rules run only in the `react()` preset, so they stay off Vue TSX.

```bash
pnpm i -D oxlint tsrs @falcondev-oss/configs
```

**`oxlint.config.ts`:**

```ts
import base, { effect, tanstackQuery, vue } from '@falcondev-oss/configs/oxlint'
import { defineConfig } from 'oxlint'

export default defineConfig({
  extends: [base, vue(), effect(['server/**']), tanstackQuery()],
  // oxlint reads `env` from the root config only
  env: base.env,
})
```

With [Vite+](https://viteplus.dev), put the same object in the `lint` field of `vite.config.ts` and run `vp lint`.

Each preset takes the files it applies to and has a default:

| Preset            | Default files                   | Adds                                                                                 |
| ----------------- | ------------------------------- | ------------------------------------------------------------------------------------ |
| `vue()`           | `**/*.tsx`                      | `jsx-a11y` plugin, Vue TSX slot rules                                                |
| `react()`         | `**/*.{jsx,tsx}`                | `react` and `jsx-a11y` plugins, React Compiler and hook rules                        |
| `reactNative()`   | `**/*.{js,jsx,ts,tsx}`          | Hermes `crypto` global, React Native false positives. Use it together with `react()` |
| `effect()`        | `**/*.{ts,tsx,mts,cts}`         | `Clock` instead of `new Date()`, no service constructor imports                      |
| `tanstackQuery()` | all JS and TS files             | `@tanstack/eslint-plugin-query`                                                      |
| `playwright()`    | `**/e2e/**`, `**/*.e2e.{js,ts}` | `eslint-plugin-playwright` and locator rules                                         |

A preset applies its rules in an override, and overrides win over root `rules`. To turn off a preset rule, do it in an override for the same files (for `react()` and `vue()`, also repeat `plugins: ['jsx-a11y']` there):

```ts
overrides: [{ files: ['server/jobs/**'], rules: { 'falcondev/no-raw-time-read': 'off' } }]
```

Type-aware rules need [`tsrs`](https://www.npmjs.com/package/tsrs) (or `oxlint-tsgolint`). Type errors are not reported: keep your type check, or set `options.typeCheck: true`.

### oxfmt

The same style as the Prettier config, for [oxfmt](https://oxc.rs/docs/guide/usage/formatter). oxfmt has no `extends`: spread the config and append your own ignore patterns. oxfmt also reads `.gitignore` and `.prettierignore`.

```bash
pnpm i -D oxfmt @falcondev-oss/configs
```

**`oxfmt.config.ts`:**

```ts
import base from '@falcondev-oss/configs/oxfmt'
import { defineConfig } from 'oxfmt'

export default defineConfig({
  ...base,
  sortTailwindcss: { ...base.sortTailwindcss, stylesheet: './app/assets/css/main.css' },
  ignorePatterns: [...base.ignorePatterns, 'server/generated/'],
})
```

With Vite+, put the same object in the `fmt` field of `vite.config.ts`.

### fallow

Rules for [fallow](https://fallow.tools) dead-code analysis.

```bash
pnpm i -D fallow @falcondev-oss/configs
```

**`.fallowrc.jsonc`:**

```jsonc
{
  "$schema": "./node_modules/fallow/schema.json",
  "extends": ["npm:@falcondev-oss/configs/src/fallow/fallow.jsonc"],
  "entry": ["scripts/*.ts"],
}
```

`rules` merges key by key with the shared config. An array in your config replaces the shared one: repeat the shared `ignoreExports` and `ignoreFindings` entries when you set your own.

### Prettier

```bash
pnpm i -D prettier prettier-plugin-tailwindcss @falcondev-oss/configs
```

**`prettier.config.js`:**

```js
export { default } from '@falcondev-oss/configs/prettier'
```

### commitlint

**`commitlint.config.js`:**

```js
export default {
  extends: ['@falcondev-oss/configs/commitlint'],
}
```

### VSCode settings

**`.vscode/settings.json`:**

```json
{
  "prettier.enable": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true,
    "source.organizeImports": false
  },
  "eslint.experimental.useFlatConfig": true,
  "eslint.validate": [
    "javascript",
    "javascriptreact",
    "typescript",
    "typescriptreact",
    "vue",
    "html",
    "markdown",
    "json",
    "jsonc",
    "yaml",
    "dockercompose"
  ]
}
```

### lint-staged

**`lint-staged.config.js`:**

```js
// @ts-check
// @ts-ignore
export const NO_COLOR = process.env.VSCODE_GIT_COMMAND ? ' --no-color' : ''

// eslint-disable-next-line no-console
console.log('[lint-staged]')

/** @param {{ before?: (string | (() => string))[], after?: (string | (() => string))[] }} options */
export function lintstagedConfig({ before = [], after = [] } = {}) {
  return {
    '*': [
      ...before,
      'eslint --cache --cache-location node_modules/.cache/eslint/ --cache-strategy content --no-warn-ignored --fix',
      'prettier --cache --cache-strategy content --log-level warn --ignore-unknown --no-error-on-unmatched-pattern --write',
      ...after,
    ],
  }
}

export default lintstagedConfig({
  before: [() => `pnpm${NO_COLOR} type-check`],
})
```

### Ignore files

**`.prettierignore`:**

```ignore
dist/
.nuxt/
.output/
.temp/

pnpm-lock.yaml
```

### Package scripts

**`package.json`:**

```json
{
  "scripts": {
    "prepare": "[ -z \"$CI\" ] && husky || true",
    "eslint:cmd": "_ () { cd \"$1\" && eslint --cache --cache-location node_modules/.cache/eslint/ --cache-strategy content  $(shift; echo \"$@\") . ; }; _",
    "prettier:cmd": "_ () { cd \"$1\" && prettier --cache --cache-strategy content --log-level warn  $(shift; echo \"$@\") . ; }; _",
    "prettier:cmd:root": "_ () { pnpm prettier:cmd \"$1\" --ignore-path=.gitignore --ignore-path=.prettierignore --ignore-path=.prettierignore.root  $(shift; echo \"$@\") ; }; _",
    "lint:root": "pnpm eslint:cmd \"$PWD\" && pnpm prettier:cmd:root \"$PWD\" --check",
    "lint:fix:root": "pnpm eslint:cmd \"$PWD\" --fix && pnpm prettier:cmd:root \"$PWD\" --write"
  }
}
```

**Inside a package:**

```json
{
  "scripts": {
    "lint": "pnpm -w eslint:cmd \"$PWD\" && pnpm -w prettier:cmd \"$PWD\" --check",
    "lint:fix": "pnpm -w eslint:cmd \"$PWD\" --fix && pnpm -w prettier:cmd \"$PWD\" --write"
  }
}
```
