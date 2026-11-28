// @ts-check
import { defineRule } from '@oxlint/plugins'

/** @import { ESTree } from '@oxlint/plugins' */

export const noComputedJsxSlotChildrenRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow component children that evaluate to an object literal instead of being one.',
    },
    messages: {
      computedSlots:
        'The JSX transform only reads a literal child object as slots, so this expression becomes default-slot content and renders as `[object Object]`. Pass the slots through the `v-slots` prop of `{{component}}` instead.',
    },
  },
  createOnce(context) {
    return {
      JSXExpressionContainer(node) {
        if (node.parent.type !== 'JSXElement') return

        const { name } = node.parent.openingElement
        if (!isComponent(name)) return

        const { expression } = node
        if (expression.type === 'JSXEmptyExpression') return
        if (unwrap(expression).type === 'ObjectExpression') return

        if (yieldsObjectLiteral(expression)) {
          context.report({
            node,
            messageId: 'computedSlots',
            data: { component: context.sourceCode.getText(name) },
          })
        }
      },
    }
  },
})

/**
 * @param {ESTree.JSXElementName} name
 */
function isComponent(name) {
  if (name.type === 'JSXMemberExpression') return true
  return name.type === 'JSXIdentifier' && /^[A-Z]/.test(name.name)
}

/**
 * @param {ESTree.Expression} node
 * @returns {ESTree.Expression}
 */
function unwrap(node) {
  let current = node
  while (
    current.type === 'ParenthesizedExpression' ||
    current.type === 'TSAsExpression' ||
    current.type === 'TSSatisfiesExpression' ||
    current.type === 'TSNonNullExpression'
  ) {
    current = current.expression
  }
  return current
}

/**
 * @param {ESTree.Expression} node
 * @returns {boolean}
 */
function yieldsObjectLiteral(node) {
  const expression = unwrap(node)
  if (expression.type === 'ObjectExpression') return true
  if (expression.type === 'ConditionalExpression')
    return yieldsObjectLiteral(expression.consequent) || yieldsObjectLiteral(expression.alternate)
  if (expression.type === 'LogicalExpression') return yieldsObjectLiteral(expression.right)
  if (expression.type === 'SequenceExpression') {
    const last = expression.expressions.at(-1)
    return last !== undefined && yieldsObjectLiteral(last)
  }
  return false
}
