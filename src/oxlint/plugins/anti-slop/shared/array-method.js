// @ts-check
/** @import { ESTree, SourceCode, Variable } from '@oxlint/plugins' */
import { resolveVariable } from './scope.js'

/**
 * Unwrap syntax-only wrappers when inspecting array methods and accumulator references.
 * @param {ESTree.Node} node
 * @returns {ESTree.Node}
 */
export function unwrapArrayExpression(node) {
  while (
    node.type === 'ParenthesizedExpression' ||
    node.type === 'ChainExpression' ||
    node.type === 'TSAsExpression' ||
    node.type === 'TSTypeAssertion' ||
    node.type === 'TSNonNullExpression' ||
    node.type === 'TSSatisfiesExpression'
  ) {
    node = node.expression
  }
  return node
}

/**
 * Resolve a local binding by scope, not by identifier spelling.
 * @param {SourceCode} sourceCode
 * @param {ESTree.Node} node
 * @returns {Variable | null}
 */
export function resolveArrayBinding(sourceCode, node) {
  const unwrapped = unwrapArrayExpression(node)
  if (unwrapped.type !== 'Identifier') {
    return null
  }
  return resolveVariable(sourceCode, unwrapped)
}

/**
 * Read static method names, including computed string literals, without evaluating expressions.
 * @param {ESTree.Node} node
 * @returns {{ name: string, object: ESTree.Node } | null}
 */
export function arrayMethodTarget(node) {
  const unwrapped = unwrapArrayExpression(node)
  if (unwrapped.type !== 'MemberExpression') {
    return null
  }
  const property = unwrapped.property
  if (!unwrapped.computed && property.type === 'Identifier') {
    return { name: property.name, object: unwrapped.object }
  }
  if (unwrapped.computed && property.type === 'Literal' && typeof property.value === 'string') {
    return { name: property.value, object: unwrapped.object }
  }
  return null
}

/**
 * @param {ESTree.TSType} type
 * @returns {boolean}
 */
function isArrayAnnotation(type) {
  if (type.type === 'TSArrayType' || type.type === 'TSTupleType') {
    return true
  }
  if (type.type === 'TSParenthesizedType') {
    return isArrayAnnotation(type.typeAnnotation)
  }
  if (type.type === 'TSTypeOperator' && type.operator === 'readonly') {
    return isArrayAnnotation(type.typeAnnotation)
  }
  return (
    type.type === 'TSTypeReference' &&
    type.typeName.type === 'Identifier' &&
    (type.typeName.name === 'Array' || type.typeName.name === 'ReadonlyArray')
  )
}

const ARRAY_RETURNING_METHODS = new Set([
  'map',
  'filter',
  'flatMap',
  'slice',
  'concat',
  'toSorted',
  'toReversed',
  'toSpliced',
])

/**
 * Recognize local array evidence; unknown receivers and iterator pipelines are deliberately excluded.
 * @param {SourceCode} sourceCode
 * @param {ESTree.Node} node
 * @param {Set<Variable>} [visited]
 * @returns {boolean}
 */
export function isKnownArrayExpression(sourceCode, node, visited = new Set()) {
  const unwrapped = unwrapArrayExpression(node)
  if (unwrapped.type === 'ArrayExpression') {
    return true
  }
  if (unwrapped.type === 'CallExpression') {
    const method = arrayMethodTarget(unwrapped.callee)
    return (
      method !== null &&
      ARRAY_RETURNING_METHODS.has(method.name) &&
      isKnownArrayExpression(sourceCode, method.object, visited)
    )
  }
  if (unwrapped.type !== 'Identifier') {
    return false
  }
  const variable = resolveArrayBinding(sourceCode, unwrapped)
  if (variable === null || visited.has(variable)) {
    return false
  }
  visited.add(variable)
  if (variable.references.some((reference) => reference.isWrite() && !reference.init)) {
    return false
  }
  for (const identifier of variable.identifiers) {
    const annotation = identifier.typeAnnotation?.typeAnnotation
    if (annotation !== undefined) {
      return isArrayAnnotation(annotation)
    }
  }
  const init = constInitializer(variable)
  return init !== null && isKnownArrayExpression(sourceCode, init, visited)
}

/**
 * The initializer of a `const x = ...` binding, or null for any other definition.
 * @param {Variable} variable
 * @returns {ESTree.Expression | null}
 */
export function constInitializer(variable) {
  for (const definition of variable.defs) {
    if (
      definition.type === 'Variable' &&
      definition.node.type === 'VariableDeclarator' &&
      definition.node.id.type === 'Identifier' &&
      definition.node.init !== null &&
      definition.node.parent.type === 'VariableDeclaration' &&
      definition.node.parent.kind === 'const'
    ) {
      return definition.node.init
    }
  }
  return null
}
