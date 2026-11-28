// @ts-check
import { defineRule } from '@oxlint/plugins'

/** @import { ESTree } from '@oxlint/plugins' */

export const noRawTimeReadRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow reading the wall clock directly, so every read goes through the Effect `Clock` that tests can control.',
    },
    messages: {
      rawTimeRead:
        '`{{read}}` reads the wall clock. Read `new Date(yield* Clock.currentTimeMillis)`, or take "now" from a caller that does.',
    },
  },
  createOnce(context) {
    return {
      NewExpression(node) {
        if (isIdentifier(node.callee, 'Date') && node.arguments.length === 0)
          context.report({ node, messageId: 'rawTimeRead', data: { read: 'new Date()' } })
      },
      MemberExpression(node) {
        if (isIdentifier(node.object, 'Date') && isProperty(node, 'now'))
          context.report({ node, messageId: 'rawTimeRead', data: { read: 'Date.now' } })
      },
      CallExpression(node) {
        const { callee } = node
        if (callee.type !== 'MemberExpression' || !isIdentifier(callee.object, 'DateTime')) return

        // Luxon's `local()` and `utc()` without date parts are `now()` in another zone.
        const [first] = node.arguments
        const reads =
          !first || first.type === 'ObjectExpression' ? ['now', 'local', 'utc'] : ['now']
        const name = reads.find((read) => isProperty(callee, read))
        if (name)
          context.report({ node, messageId: 'rawTimeRead', data: { read: `DateTime.${name}()` } })
      },
    }
  },
})

/**
 * @param {ESTree.Node} node
 * @param {string} name
 */
function isIdentifier(node, name) {
  return node.type === 'Identifier' && node.name === name
}

/**
 * @param {ESTree.MemberExpression} node
 * @param {string} name
 */
function isProperty(node, name) {
  return !node.computed && node.property.type === 'Identifier' && node.property.name === name
}
