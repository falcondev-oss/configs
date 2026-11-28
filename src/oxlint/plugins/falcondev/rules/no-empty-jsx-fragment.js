// @ts-check
import { defineRule } from '@oxlint/plugins'

/** @import { ESTree } from '@oxlint/plugins' */

export const noEmptyJsxFragmentRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow empty JSX fragments, which crash Vue when they land in a slot. In a slot, return `[]` for the empty branch (`() => (cond ? [<X />] : [])`) or spread it in among siblings (`...(cond ? [<X />] : [])`); anywhere else render `null`.',
    },
    messages: {
      emptyFragment:
        "{{fix}} An empty fragment compiles to a Fragment vnode with `null` children, and Vue's `ensureValidVNode` recurses into those without a null guard, so one that reaches `renderSlot` throws `Cannot read properties of null (reading 'some')` and blanks the page.",
    },
  },
  createOnce(context) {
    return {
      JSXFragment(node) {
        if (node.children.some((child) => isRendered(child))) return

        context.report({ node, messageId: 'emptyFragment', data: { fix: rewriteFor(node) } })
      },
      JSXElement(node) {
        if (
          node.openingElement.name.type !== 'JSXIdentifier' ||
          node.openingElement.name.name !== 'Fragment'
        )
          return
        if (node.children.some((child) => isRendered(child))) return

        context.report({ node, messageId: 'emptyFragment', data: { fix: rewriteFor(node) } })
      },
    }
  },
})

/**
 * @param {ESTree.JSXChild} child
 */
function isRendered(child) {
  if (child.type === 'JSXText') return child.value.trim() !== '' || !child.value.includes('\n')
  if (child.type === 'JSXExpressionContainer') return child.expression.type !== 'JSXEmptyExpression'
  return true
}

/**
 * @param {ESTree.JSXFragment | ESTree.JSXElement} node
 */
function rewriteFor(node) {
  const array = enclosingArray(node)
  if (!array) return 'Render `null` instead.'

  return array.elements.length === 1
    ? 'Return `[]` for the empty branch instead, so the slot yields no element at all: `() => (cond ? [<X />] : [])`.'
    : 'Spread the conditional in instead, so the empty branch contributes no element: `...(cond ? [<X />] : [])`.'
}

// Find the containing array through value-preserving wrappers.
/**
 * @param {ESTree.JSXFragment | ESTree.JSXElement} node
 */
function enclosingArray(node) {
  /** @type {ESTree.Node} */ let current = node
  /** @type {ESTree.Node | undefined} */ let parent = current.parent

  while (
    parent?.type === 'ParenthesizedExpression' ||
    parent?.type === 'TSAsExpression' ||
    (parent?.type === 'ConditionalExpression' && parent.test !== current) ||
    (parent?.type === 'LogicalExpression' && parent.right === current)
  ) {
    current = parent
    parent = current.parent
  }

  return parent?.type === 'ArrayExpression' ? parent : undefined
}
