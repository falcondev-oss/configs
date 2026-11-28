// @ts-check
import { defineRule } from '@oxlint/plugins'

/** @import { ESTree } from '@oxlint/plugins' */

export const noSlotsInComputedRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow deriving a `computed` from `slots`, which is not a reactive source.',
    },
    messages: {
      slotsInComputed:
        'This `computed` reads `slots`, which is not reactive, so it tracks no dependency and keeps its first value for the life of the component instance. Read the slot during render instead.',
    },
  },
  createOnce(context) {
    return {
      Identifier(node) {
        if (node.name !== 'slots') return
        if (isNotASlotsRead(node)) return

        const computedCall = enclosingComputedCall(node)
        if (computedCall) {
          context.report({ node: computedCall, messageId: 'slotsInComputed' })
        }
      },
    }
  },
})

// Ignore bindings and unrelated properties named slots.
/**
 * @param {ESTree.Node} node
 */
function isNotASlotsRead(node) {
  const { parent } = node
  if (!parent) return false
  if (parent.type === 'Property') return parent.key === node && !parent.computed
  if (parent.type === 'MemberExpression') return parent.property === node && !parent.computed
  if (parent.type === 'VariableDeclarator') return parent.id === node
  return parent.type === 'ImportSpecifier'
}

/**
 * @param {ESTree.Node} node
 */
function enclosingComputedCall(node) {
  /** @type {ESTree.Node | null | undefined} */ let current = node
  /** @type {ESTree.Node | undefined} */ let child

  while (current) {
    if (
      current.type === 'CallExpression' &&
      current.callee.type === 'Identifier' &&
      current.callee.name === 'computed' &&
      current.callee !== child
    ) {
      return current
    }
    child = current
    current = current.parent
  }
}
