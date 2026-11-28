// @ts-check
import { defineRule } from '@oxlint/plugins'

import {
  classifyUnsafeDictionary,
  classifyUnsafeDictionaryValue,
  createTypeEnvironment,
} from '../shared/dictionary-types.js'

/** @import { ESTree } from '@oxlint/plugins' */
/** @import { TypeEnvironment } from '../shared/dictionary-types.js' */

/** @type {ReadonlySet<string>} */ const typeNodeKinds = new Set([
  'JSDocNonNullableType',
  'JSDocNullableType',
  'JSDocUnknownType',
  'TSAnyKeyword',
  'TSArrayType',
  'TSBigIntKeyword',
  'TSBooleanKeyword',
  'TSConditionalType',
  'TSConstructorType',
  'TSFunctionType',
  'TSImportType',
  'TSIndexedAccessType',
  'TSInferType',
  'TSIntersectionType',
  'TSIntrinsicKeyword',
  'TSLiteralType',
  'TSMappedType',
  'TSNamedTupleMember',
  'TSNeverKeyword',
  'TSNullKeyword',
  'TSNumberKeyword',
  'TSObjectKeyword',
  'TSParenthesizedType',
  'TSStringKeyword',
  'TSSymbolKeyword',
  'TSTemplateLiteralType',
  'TSThisType',
  'TSTupleType',
  'TSTypeLiteral',
  'TSTypeOperator',
  'TSTypePredicate',
  'TSTypeQuery',
  'TSTypeReference',
  'TSUndefinedKeyword',
  'TSUnionType',
  'TSUnknownKeyword',
  'TSVoidKeyword',
])

/**
 * @param {ESTree.Node} node
 * @returns {node is ESTree.TSType}
 */
function isTypeNode(node) {
  return typeNodeKinds.has(node.type)
}

/**
 * @param {ESTree.TSTypeReference} type
 * @returns {string | null}
 */
function typeReferenceName(type) {
  return type.typeName.type === 'Identifier' ? type.typeName.name : null
}

/**
 * @param {ESTree.Node} node
 * @returns {boolean}
 */
function isInsideTypeAliasDeclaration(node) {
  /** @type {ESTree.Node | null} */ let current = node.parent
  while (current !== null && current.type !== 'Program') {
    if (current.type === 'TSTypeAliasDeclaration') return true
    current = current.parent
  }
  return false
}

/**
 * @param {ESTree.TSType} node
 * @param {TypeEnvironment} environment
 * @returns {boolean}
 */
function isPlainAliasConsumerUse(node, environment) {
  if (node.type !== 'TSTypeReference' || node.typeArguments?.params.length) return false
  const name = typeReferenceName(node)
  return name !== null && environment.aliases.has(name) && !isInsideTypeAliasDeclaration(node)
}

/**
 * @param {ESTree.TSType} node
 * @param {TypeEnvironment} environment
 * @returns {boolean}
 */
function shouldReportType(node, environment) {
  if (isPlainAliasConsumerUse(node, environment)) return false
  if (classifyUnsafeDictionary(node, environment) === null) return false
  /** @type {ESTree.Node | null} */ let current = node.parent
  while (current !== null && current.type !== 'Program') {
    if (isTypeNode(current) && classifyUnsafeDictionary(current, environment) !== null) return false
    current = current.parent
  }
  return true
}

export const noUnsafeDictionaryTypeRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow object-dictionary contracts whose direct value type is unknown, any, object, {}, or a union/alias containing one of those escape hatches.',
    },
    messages: {
      unsafeDictionary:
        "This dictionary's {{value}} value type gives callers no concrete value contract. Use an owner/schema-derived value type; parse external payloads before insertion.",
    },
  },
  createOnce(context) {
    /** @type {TypeEnvironment | null} */ let environment = null
    const report = (/** @type {ESTree.Node} */ node, /** @type {string} */ value) => {
      context.report({ node, messageId: 'unsafeDictionary', data: { value } })
    }
    const reportIfUnsafe = (/** @type {ESTree.TSType} */ node) => {
      if (environment === null || !shouldReportType(node, environment)) return
      const unsafe = classifyUnsafeDictionary(node, environment)
      if (unsafe === null) return
      report(node, unsafe.unsafeValue)
    }

    return {
      Program(node) {
        environment = createTypeEnvironment(node)
      },
      TSTypeReference: reportIfUnsafe,
      TSTypeLiteral: reportIfUnsafe,
      TSMappedType: reportIfUnsafe,
      TSIndexSignature(node) {
        if (
          environment === null ||
          node.typeAnnotation === null ||
          node.parent.type === 'TSTypeLiteral'
        )
          return
        const unsafe = classifyUnsafeDictionaryValue(
          node.typeAnnotation.typeAnnotation,
          environment,
        )
        if (unsafe !== null) report(node, unsafe.unsafeValue)
      },
    }
  },
})
