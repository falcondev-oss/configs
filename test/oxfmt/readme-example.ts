// The `oxfmt.config.ts` example of the README, type-checked by `pnpm type-check`.
import base from '@falcondev-oss/configs/oxfmt'
import { defineConfig } from 'oxfmt'

export default defineConfig({
  ...base,
  sortTailwindcss: { ...base.sortTailwindcss, stylesheet: './app/assets/css/main.css' },
  ignorePatterns: [...base.ignorePatterns, 'server/generated/'],
})

// the other options keep their oxfmt types
export const semi: boolean | undefined = base.semi
export const printWidth: number | undefined = base.printWidth
