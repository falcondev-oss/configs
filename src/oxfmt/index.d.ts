import type { OxfmtConfig } from 'oxfmt'

export declare const oxfmtConfig: OxfmtConfig &
  Required<Pick<OxfmtConfig, 'ignorePatterns' | 'sortTailwindcss'>>

export default oxfmtConfig
