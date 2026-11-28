// @ts-check
import { defineRule } from '@oxlint/plugins'

/** @import { ESTree } from '@oxlint/plugins' */

export const e2eLiteralLocatorNameRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Require the accessible name in `getByRole(role, { name })` and `getByLabel(text)` to be written inline as the text the user sees, not taken from a variable, lookup or helper.',
    },
    messages: {
      literal:
        "Write the accessible name inline as the text the user sees: a string or regex literal like `{ name: 'Save', exact: true }`, or a template literal with that text around the test data. When the whole name is generated test data such as `org.name`, disable this line with that reason.",
    },
  },
  createOnce(context) {
    const check = (/** @type {ESTree.Node | undefined} */ node) => {
      if (node && !isLiteralText(node)) context.report({ node, messageId: 'literal' })
    }
    return {
      CallExpression(node) {
        const { callee } = node
        if (callee.type !== 'MemberExpression' || callee.property.type !== 'Identifier') return
        if (callee.property.name === 'getByLabel') check(node.arguments[0])
        if (callee.property.name !== 'getByRole') return
        const [, options] = node.arguments
        if (options?.type !== 'ObjectExpression') {
          check(options)
          return
        }
        for (const property of options.properties) {
          if (property.type === 'SpreadElement') check(property)
          else if (property.key.type === 'Identifier' && property.key.name === 'name')
            check(property.value)
        }
      },
    }
  },
})

/**
 * @param {ESTree.Node} node
 * @returns {boolean}
 */
function isLiteralText(node) {
  if (node.type === 'TemplateLiteral') return true
  if (node.type === 'ConditionalExpression')
    return isLiteralText(node.consequent) && isLiteralText(node.alternate)
  return node.type === 'Literal' && (typeof node.value === 'string' || 'regex' in node)
}
