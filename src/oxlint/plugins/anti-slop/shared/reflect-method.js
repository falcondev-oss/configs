// @ts-check
/** @import { ESTree, Scope, SourceCode, Variable } from '@oxlint/plugins' */

/**
 * @param {SourceCode} sourceCode
 * @param {ESTree.IdentifierReference} identifier
 * @returns {Variable | null}
 */
function resolveVariable(sourceCode, identifier) {
  /** @type {Scope | null} */ let scope = sourceCode.getScope(identifier)
  while (scope !== null) {
    const variable = scope.set.get(identifier.name)
    if (variable !== undefined) return variable
    scope = scope.upper
  }
  return null
}

/**
 * @param {SourceCode} sourceCode
 * @param {ESTree.Expression} expression
 * @returns {boolean}
 */
function isGlobalReflect(sourceCode, expression) {
  if (expression.type !== 'Identifier' || expression.name !== 'Reflect') return false
  if (sourceCode.isGlobalReference(expression)) return true
  const variable = resolveVariable(sourceCode, expression)
  return variable === null || variable.defs.length === 0
}

/**
 * @param {SourceCode} sourceCode
 * @param {ESTree.Expression} callee
 * @param {string} methodName
 * @returns {boolean}
 */
export function isGlobalReflectMethodCall(sourceCode, callee, methodName) {
  if (!('property' in callee) || !('object' in callee) || !('computed' in callee)) return false
  if (!isGlobalReflect(sourceCode, callee.object)) return false
  const property = callee.property
  return callee.computed
    ? property.type === 'Literal' && property.value === methodName
    : property.type === 'Identifier' && property.name === methodName
}
