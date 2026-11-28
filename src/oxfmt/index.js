// @ts-check
/** @import { OxfmtConfig } from 'oxfmt' */

/**
 * Shared oxfmt options. oxfmt has no `extends`: spread this into your config and append to
 * `ignorePatterns`. oxfmt also reads `.gitignore` and `.prettierignore`.
 * @satisfies {OxfmtConfig}
 */
export const oxfmtConfig = {
  semi: false,
  singleQuote: true,
  printWidth: 100,
  htmlWhitespaceSensitivity: 'ignore',
  quoteProps: 'consistent',
  sortPackageJson: true,
  sortTailwindcss: {
    functions: ['tw'],
    attributes: ['style'],
  },
  ignorePatterns: [
    '.agents/',
    'pnpm-lock.yaml',
    'dist/',
    '.nuxt/',
    '.nitro/',
    '.output/',
    '.temp/',
    '.types/',
    '.expo/',
  ],
}

export default oxfmtConfig
