// @ts-check
/** @import { ESTree } from '@oxlint/plugins' */

/**
 * @typedef {Readonly<Record<string, readonly string[]>>} VisitorKeys
 */

/**
 * @param {unknown} value
 * @returns {value is ESTree.Node}
 */
function isNode(value) {
  return (
    typeof value === 'object' && value !== null && 'type' in value && typeof value.type === 'string'
  )
}

/**
 * @param {ESTree.Node} node
 * @param {VisitorKeys} visitorKeys
 * @param {Set<string>} names
 * @returns {void}
 */
function collectInferTypeParameterNames(node, visitorKeys, names) {
  if (node.type === 'TSInferType') names.add(node.typeParameter.name.name)
  const record = /** @type {Readonly<Record<string, unknown>>} */ (/** @type {unknown} */ (node))
  const keys = visitorKeys[node.type] ?? []
  for (const key of keys) {
    const value = record[key]
    if (isNode(value)) {
      collectInferTypeParameterNames(value, visitorKeys, names)
      continue
    }
    if (!Array.isArray(value)) continue
    for (const child of value) {
      if (isNode(child)) collectInferTypeParameterNames(child, visitorKeys, names)
    }
  }
}

/**
 * @param {ESTree.Node} node
 * @param {VisitorKeys} visitorKeys
 * @returns {ReadonlySet<string>}
 */
export function lexicalTypeParameterNames(node, visitorKeys) {
  const names = /** @type {Set<string>} */ (new Set())
  /** @type {ESTree.Node} */ let descendant = node
  /** @type {ESTree.Node | null} */ let current = node
  while (current !== null && current.type !== 'Program') {
    if ('typeParameters' in current) {
      const parameters = current.typeParameters?.params ?? []
      for (const parameter of parameters) {
        names.add(parameter.name.name)
      }
    }
    if (
      current.type === 'TSMappedType' &&
      (descendant === current.nameType || descendant === current.typeAnnotation)
    ) {
      names.add(current.key.name)
    }
    if (current.type === 'TSConditionalType' && descendant === current.trueType) {
      collectInferTypeParameterNames(current.extendsType, visitorKeys, names)
    }
    descendant = current
    current = current.parent
  }
  return names
}
