import type { OxlintConfig } from 'oxlint'

type Preset = (files?: string[]) => OxlintConfig

export declare const base: OxlintConfig & Required<Pick<OxlintConfig, 'env'>>
export declare const vue: Preset
export declare const react: Preset
export declare const reactNative: Preset
export declare const effect: Preset
export declare const tanstackQuery: Preset
export declare const playwright: Preset

export default base
