// @ts-check
import { defineRule } from '@oxlint/plugins'
/** @import { ESTree } from '@oxlint/plugins' */

/**
 * @typedef {ESTree.TSAsExpression | ESTree.TSTypeAssertion} TypeAssertionExpression
 */

/**
 * @param {ESTree.Node} node
 * @returns {node is TypeAssertionExpression}
 */
function isTypeAssertionExpression(node) {
  return node.type === 'TSAsExpression' || node.type === 'TSTypeAssertion'
}

/**
 * @param {ESTree.Expression} expression
 * @returns {ESTree.Expression}
 */
function unwrapParenthesizedExpression(expression) {
  let current = expression
  while (current.type === 'ParenthesizedExpression') {
    current = current.expression
  }
  return current
}

/**
 * @param {TypeAssertionExpression} node
 * @returns {boolean}
 */
function isConstAssertion(node) {
  const { typeAnnotation } = node
  return (
    typeAnnotation.type === 'TSTypeReference' &&
    typeAnnotation.typeName.type === 'Identifier' &&
    typeAnnotation.typeName.name === 'const'
  )
}

/**
 * @param {TypeAssertionExpression} node
 * @returns {boolean}
 */
function isOutermostAssertionInChain(node) {
  /** @type {ESTree.Expression} */ let current = node
  let parent = node.parent

  while (parent.type === 'ParenthesizedExpression' && parent.expression === current) {
    current = parent
    parent = parent.parent
  }

  return !isTypeAssertionExpression(parent) || parent.expression !== current
}

/**
 * @param {TypeAssertionExpression} node
 * @returns {boolean}
 */
function isForbiddenAssertionChain(node) {
  let assertionCount = 0
  let hasNonConstAssertion = false
  /** @type {ESTree.Expression} */ let current = node

  while (isTypeAssertionExpression(current)) {
    assertionCount += 1
    hasNonConstAssertion ||= !isConstAssertion(current)
    current = unwrapParenthesizedExpression(current.expression)
  }

  return assertionCount > 1 && hasNonConstAssertion
}

export const noChainedTypeAssertionsRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow chained TypeScript as and angle-bracket assertions, including parenthesized chains.',
    },
    messages: {
      chained:
        'This assertion chain discards type evidence. Keep the original precise type, or parse untrusted input at its boundary before narrowing it.',
    },
  },
  createOnce(context) {
    const checkTypeAssertion = (/** @type {TypeAssertionExpression} */ node) => {
      if (!isOutermostAssertionInChain(node) || !isForbiddenAssertionChain(node)) return
      context.report({ node, messageId: 'chained' })
    }

    return {
      TSAsExpression: checkTypeAssertion,
      TSTypeAssertion: checkTypeAssertion,
    }
  },
})
