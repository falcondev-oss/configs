// @ts-check
import { defineRule } from '@oxlint/plugins'
/** @import { ESTree } from '@oxlint/plugins' */

/**
 * @param {ESTree.Expression} node
 * @returns {ESTree.Expression}
 */
function unwrapParentheses(node) {
  let current = node
  while (current.type === 'ParenthesizedExpression') {
    current = current.expression
  }
  return current
}

/**
 * @param {ESTree.Expression} node
 * @returns {boolean}
 */
function isEmptyObjectExpression(node) {
  return node.type === 'ObjectExpression' && node.properties.length === 0
}

/**
 * @param {ESTree.Expression} node
 * @returns {boolean}
 */
function isConditionalEmptyObjectSpread(node) {
  const conditional = unwrapParentheses(node)
  return (
    conditional.type === 'ConditionalExpression' &&
    (isEmptyObjectExpression(conditional.consequent) ||
      isEmptyObjectExpression(conditional.alternate))
  )
}

export const noConditionalEmptyObjectSpreadRule = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Disallow object spreads that conditionally spread an empty object to omit fields.',
    },
    messages: {
      avoid:
        'This conditional spread hides property omission behind an empty object. Build the object in separate statements and add the property only when present.',
    },
  },
  createOnce(context) {
    return {
      SpreadElement(node) {
        if (node.parent.type !== 'ObjectExpression') return

        if (isConditionalEmptyObjectSpread(node.argument)) {
          context.report({ node, messageId: 'avoid' })
        }
      },
    }
  },
})
