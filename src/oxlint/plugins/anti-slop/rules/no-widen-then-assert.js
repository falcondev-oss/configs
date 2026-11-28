// @ts-check
import { defineRule } from '@oxlint/plugins'
/** @import { ESTree, Variable } from '@oxlint/plugins' */

/**
 * @typedef {'top' | 'object' | 'record'} BroadTypeKind
 */

/**
 * @typedef {{
 *   readonly type: ESTree.TSType | null
 * }} KnownValueEvidence
 */

const functionBoundaryTypes = new Set([
  'ArrowFunctionExpression',
  'FunctionDeclaration',
  'FunctionExpression',
  'TSDeclareFunction',
  'TSEmptyBodyFunctionExpression',
])

/**
 * @param {ESTree.Expression} expression
 * @returns {ESTree.Expression}
 */
function unwrapExpressionParentheses(expression) {
  let current = expression
  while (current.type === 'ParenthesizedExpression') current = current.expression
  return current
}

/**
 * @param {ESTree.TSType} type
 * @returns {ESTree.TSType}
 */
function unwrapTypeParentheses(type) {
  let current = type
  while (current.type === 'TSParenthesizedType') current = current.typeAnnotation
  return current
}

/**
 * @param {ESTree.TSTypeReference} type
 * @returns {string | null}
 */
function typeReferenceName(type) {
  return type.typeName.type === 'Identifier' ? type.typeName.name : null
}

/**
 * @param {ESTree.TSType} type
 * @returns {boolean}
 */
function isUnknownOrAnyType(type) {
  const unwrapped = unwrapTypeParentheses(type)
  return unwrapped.type === 'TSUnknownKeyword' || unwrapped.type === 'TSAnyKeyword'
}

/**
 * @param {ESTree.TSType} type
 * @returns {boolean}
 */
function isBroadRecordKeyType(type) {
  const unwrapped = unwrapTypeParentheses(type)
  if (
    unwrapped.type === 'TSStringKeyword' ||
    unwrapped.type === 'TSNumberKeyword' ||
    unwrapped.type === 'TSSymbolKeyword'
  ) {
    return true
  }
  if (unwrapped.type === 'TSUnionType') return unwrapped.types.every(isBroadRecordKeyType)
  return unwrapped.type === 'TSTypeReference' && typeReferenceName(unwrapped) === 'PropertyKey'
}

/**
 * @param {ESTree.TSType} type
 * @returns {boolean}
 */
function isBroadRecordType(type) {
  const unwrapped = unwrapTypeParentheses(type)

  if (unwrapped.type === 'TSTypeReference') {
    if (typeReferenceName(unwrapped) === 'Readonly') {
      const [inner] = unwrapped.typeArguments?.params ?? []
      return inner !== undefined && isBroadRecordType(inner)
    }

    if (typeReferenceName(unwrapped) !== 'Record') return false
    const parameters = unwrapped.typeArguments?.params ?? []
    return (
      parameters.length === 2 &&
      parameters[0] !== undefined &&
      parameters[1] !== undefined &&
      isBroadRecordKeyType(parameters[0]) &&
      isUnknownOrAnyType(parameters[1])
    )
  }

  if (unwrapped.type !== 'TSTypeLiteral' || unwrapped.members.length !== 1) return false
  const [member] = unwrapped.members
  const [parameter] = member?.type === 'TSIndexSignature' ? member.parameters : []
  return (
    member?.type === 'TSIndexSignature' &&
    member.parameters.length === 1 &&
    parameter !== undefined &&
    isBroadRecordKeyType(parameter.typeAnnotation.typeAnnotation) &&
    isUnknownOrAnyType(member.typeAnnotation.typeAnnotation)
  )
}

/**
 * @param {ESTree.TSType} type
 * @returns {BroadTypeKind | null}
 */
function broadTypeKind(type) {
  const unwrapped = unwrapTypeParentheses(type)
  if (unwrapped.type === 'TSUnknownKeyword' || unwrapped.type === 'TSAnyKeyword') return 'top'
  if (unwrapped.type === 'TSObjectKeyword') return 'object'
  return isBroadRecordType(unwrapped) ? 'record' : null
}

/**
 * @param {ESTree.TSAsExpression | ESTree.TSTypeAssertion} node
 * @returns {ESTree.Expression}
 */
function assertedExpression(node) {
  return unwrapExpressionParentheses(node.expression)
}

/**
 * @param {ESTree.Expression} expression
 * @returns {ESTree.TSAsExpression | ESTree.TSTypeAssertion | null}
 */
function assertionFromExpression(expression) {
  const unwrapped = unwrapExpressionParentheses(expression)
  return unwrapped.type === 'TSAsExpression' || unwrapped.type === 'TSTypeAssertion'
    ? unwrapped
    : null
}

/**
 * @param {string} sourceText
 * @param {ESTree.TSType} type
 * @returns {string}
 */
function normalizedTypeText(sourceText, type) {
  return sourceText.slice(type.start, type.end).replaceAll(/\s+/gu, '')
}

/**
 * @param {string} sourceText
 * @param {ESTree.TSType | null} left
 * @param {ESTree.TSType} right
 * @returns {boolean}
 */
function typesHaveSameSyntax(sourceText, left, right) {
  return (
    left !== null &&
    normalizedTypeText(sourceText, unwrapTypeParentheses(left)) ===
      normalizedTypeText(sourceText, unwrapTypeParentheses(right))
  )
}

/**
 * @param {ESTree.TSType} type
 * @returns {boolean}
 */
function isDefinitelyObjectType(type) {
  const unwrapped = unwrapTypeParentheses(type)
  switch (unwrapped.type) {
    case 'TSArrayType':
    case 'TSConstructorType':
    case 'TSFunctionType':
    case 'TSMappedType':
    case 'TSObjectKeyword':
    case 'TSTupleType': {
      return true
    }
    case 'TSTypeLiteral': {
      return unwrapped.members.length > 0
    }
    case 'TSIntersectionType': {
      return unwrapped.types.every(isDefinitelyObjectType)
    }
    case 'TSTypeOperator': {
      return unwrapped.operator === 'readonly' && isDefinitelyObjectType(unwrapped.typeAnnotation)
    }
    default: {
      return false
    }
  }
}

/**
 * @param {ESTree.TSType} type
 * @returns {boolean}
 */
function isDefinitelyNarrowerRecordType(type) {
  const unwrapped = unwrapTypeParentheses(type)
  if (unwrapped.type === 'TSTypeLiteral') {
    return unwrapped.members.some((member) => member.type !== 'TSIndexSignature')
  }

  if (unwrapped.type !== 'TSTypeReference') return false
  if (typeReferenceName(unwrapped) === 'Readonly') {
    const [inner] = unwrapped.typeArguments?.params ?? []
    return inner !== undefined && isDefinitelyNarrowerRecordType(inner)
  }
  if (typeReferenceName(unwrapped) !== 'Record') return false

  const parameters = unwrapped.typeArguments?.params ?? []
  return (
    parameters.length === 2 && parameters[1] !== undefined && !isUnknownOrAnyType(parameters[1])
  )
}

/**
 * @param {ESTree.Node} node
 * @returns {ESTree.Node | null}
 */
function functionBoundary(node) {
  let current = node.parent
  while (current !== null && current.type !== 'Program') {
    if (functionBoundaryTypes.has(current.type)) return current
    current = current.parent
  }
  return null
}

/**
 * @param {readonly {
 *     readonly references: readonly {
 *       readonly identifier: ESTree.Node
 *       readonly resolved: Variable | null
 *     }[]
 *   }[]} scopes
 * @param {ESTree.IdentifierReference} identifier
 * @returns {Variable | null}
 */
function resolvedVariableForIdentifier(scopes, identifier) {
  for (const scope of scopes) {
    const reference = scope.references.find(
      (candidate) =>
        candidate.identifier.start === identifier.start &&
        candidate.identifier.end === identifier.end,
    )
    if (reference !== undefined) return reference.resolved
  }
  return null
}

/**
 * @param {Variable} variable
 * @returns {ESTree.VariableDeclarator | null}
 */
function variableDeclarator(variable) {
  for (const definition of variable.defs) {
    if (definition.type === 'Variable' && definition.node.type === 'VariableDeclarator') {
      return definition.node
    }
  }
  return null
}

/**
 * @param {ESTree.Expression} expression
 * @param {Parameters<typeof resolvedVariableForIdentifier>[0]} scopes
 * @param {ESTree.Node | null} boundary
 * @param {ReadonlySet<Variable>} visitedVariables
 * @returns {KnownValueEvidence | null}
 */
function knownValueEvidence(expression, scopes, boundary, visitedVariables) {
  const unwrapped = unwrapExpressionParentheses(expression)

  if (unwrapped.type === 'TSAsExpression' || unwrapped.type === 'TSTypeAssertion') {
    if (broadTypeKind(unwrapped.typeAnnotation) !== null) return null
    return { type: unwrapped.typeAnnotation }
  }

  if (unwrapped.type === 'Literal' || unwrapped.type === 'TemplateLiteral') {
    return { type: null }
  }

  if (
    unwrapped.type === 'ArrayExpression' ||
    unwrapped.type === 'ArrowFunctionExpression' ||
    unwrapped.type === 'ClassExpression' ||
    unwrapped.type === 'FunctionExpression' ||
    unwrapped.type === 'NewExpression' ||
    unwrapped.type === 'ObjectExpression'
  ) {
    return { type: null }
  }

  if (unwrapped.type !== 'Identifier') return null
  const variable = resolvedVariableForIdentifier(scopes, unwrapped)
  if (variable === null || visitedVariables.has(variable)) return null

  const annotatedIdentifier = variable.identifiers.find(
    (identifier) => identifier.typeAnnotation !== null && identifier.typeAnnotation !== undefined,
  )
  const annotation = annotatedIdentifier?.typeAnnotation?.typeAnnotation
  if (annotation !== undefined && annotatedIdentifier !== undefined) {
    if (functionBoundary(annotatedIdentifier) !== boundary || broadTypeKind(annotation) !== null) {
      return null
    }
    return { type: annotation }
  }

  const declarator = variableDeclarator(variable)
  if (
    declarator === null ||
    declarator.parent.type !== 'VariableDeclaration' ||
    declarator.parent.kind !== 'const' ||
    declarator.init === null ||
    variable.references.some((reference) => reference.isWrite() && !reference.init) ||
    functionBoundary(declarator) !== boundary
  ) {
    return null
  }

  return knownValueEvidence(
    declarator.init,
    scopes,
    boundary,
    new Set([...visitedVariables, variable]),
  )
}

/**
 * @param {Variable} variable
 * @param {Parameters<typeof resolvedVariableForIdentifier>[0]} scopes
 * @returns {{
 *   readonly broadKind: BroadTypeKind
 *   readonly evidence: KnownValueEvidence
 *   readonly declaredAt: number
 *   readonly boundary: ESTree.Node | null
 * } | null}
 */
function widenedBinding(variable, scopes) {
  const declarator = variableDeclarator(variable)
  if (
    declarator === null ||
    declarator.parent.type !== 'VariableDeclaration' ||
    declarator.parent.kind !== 'const' ||
    declarator.id.type !== 'Identifier' ||
    declarator.init === null ||
    variable.references.some((reference) => reference.isWrite() && !reference.init)
  ) {
    return null
  }

  const boundary = functionBoundary(declarator)
  const declaredType = declarator.id.typeAnnotation?.typeAnnotation
  const initializerAssertion = assertionFromExpression(declarator.init)
  const initializerBroadKind =
    initializerAssertion === null ? null : broadTypeKind(initializerAssertion.typeAnnotation)
  const declaredBroadKind = declaredType === undefined ? null : broadTypeKind(declaredType)
  const broadKind = declaredBroadKind ?? initializerBroadKind
  if (broadKind === null) return null

  const originalExpression =
    initializerAssertion !== null && initializerBroadKind !== null
      ? assertedExpression(initializerAssertion)
      : declarator.init
  const evidence = knownValueEvidence(originalExpression, scopes, boundary, new Set([variable]))
  return evidence === null ? null : { broadKind, evidence, declaredAt: declarator.end, boundary }
}

/**
 * @param {string} sourceText
 * @param {BroadTypeKind} broadKind
 * @param {KnownValueEvidence} evidence
 * @param {ESTree.TSType} assertedType
 * @returns {boolean}
 */
function assertionIsNarrower(sourceText, broadKind, evidence, assertedType) {
  if (broadTypeKind(assertedType) !== null) return false
  if (broadKind === 'top') return true
  if (typesHaveSameSyntax(sourceText, evidence.type, assertedType)) return true
  if (broadKind === 'object') return isDefinitelyObjectType(assertedType)
  return isDefinitelyNarrowerRecordType(assertedType)
}

export const noWidenThenAssertRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow local const flows that explicitly widen a known value before asserting the widened binding to a narrower type.',
    },
    messages: {
      widenThenAssert:
        'Binding "{{name}}" discards type evidence and later recreates it with an assertion. Keep the precise type from initialization through use; parse boundary input once.',
    },
  },
  createOnce(context) {
    /** @type {Parameters<typeof resolvedVariableForIdentifier>[0]} */ let scopes = []

    const checkAssertion = (/** @type {ESTree.TSAsExpression | ESTree.TSTypeAssertion} */ node) => {
      const expression = assertedExpression(node)
      if (expression.type !== 'Identifier') return

      const variable = resolvedVariableForIdentifier(scopes, expression)
      if (variable === null) return
      const widened = widenedBinding(variable, scopes)
      if (
        widened === null ||
        node.start <= widened.declaredAt ||
        functionBoundary(node) !== widened.boundary ||
        !assertionIsNarrower(
          context.sourceCode.text,
          widened.broadKind,
          widened.evidence,
          node.typeAnnotation,
        )
      ) {
        return
      }

      context.report({
        node,
        messageId: 'widenThenAssert',
        data: { name: expression.name },
      })
    }

    return {
      Program() {
        scopes = context.sourceCode.scopeManager.scopes
      },
      TSAsExpression: checkAssertion,
      TSTypeAssertion: checkAssertion,
    }
  },
})
