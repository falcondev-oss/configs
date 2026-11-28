import type { OxfmtConfig, SortTailwindcssConfig } from 'oxfmt'

interface Config extends OxfmtConfig {
  ignorePatterns: string[]
  sortTailwindcss: SortTailwindcssConfig
}

declare const config: Config

export default config
