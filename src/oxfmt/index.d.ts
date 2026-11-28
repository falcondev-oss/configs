import type { OxfmtConfig, SortTailwindcssConfig } from 'oxfmt'

declare const config: Omit<OxfmtConfig, 'ignorePatterns' | 'sortTailwindcss'> & {
  ignorePatterns: string[]
  sortTailwindcss: SortTailwindcssConfig
}

export default config
