// @ts-check
/** @import { ESTree, Scope, SourceCode, Variable } from '@oxlint/plugins' */

/**
 * Resolve an identifier to its binding by walking lexical scopes upward.
 * @param {SourceCode} sourceCode
 * @param {ESTree.Node & { name: string }} identifier
 * @returns {Variable | null}
 */
export function resolveVariable(sourceCode, identifier) {
  /** @type {Scope | null} */
  let scope = sourceCode.getScope(identifier)
  while (scope !== null) {
    const variable = scope.set.get(identifier.name)
    if (variable !== undefined) {
      return variable
    }
    scope = scope.upper
  }
  return null
}
