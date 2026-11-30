import type { OxlintConfig } from 'oxlint'

type Preset = (files?: string[]) => OxlintConfig

export declare const base: OxlintConfig & Required<Pick<OxlintConfig, 'env'>>
export declare const vue: Preset
export declare const react: Preset
export declare const reactNative: Preset
export interface EffectBoundaries {
  /** Names of calls that run an `async` callback as a Promise, e.g. `['authApi', 'assign']` */
  boundaryCalls?: string[]
  /** Parameter types that mark a function as running inside a transaction; `TransactionClient` is built in */
  boundaryParameterTypes?: string[]
}
export declare const effect: (files?: string[], boundaries?: EffectBoundaries) => OxlintConfig
export declare const tanstackQuery: Preset
export declare const playwright: Preset

export default base
