// @ts-check
import { defineRule } from '@oxlint/plugins'
/** @import { ESTree } from '@oxlint/plugins' */

const FORBIDDEN_SYMBOL_NAME = 'shape'

/**
 * @param {string} name
 * @returns {boolean}
 */
function containsForbiddenSymbolName(name) {
  return name.toLowerCase().includes(FORBIDDEN_SYMBOL_NAME)
}

export const noForbiddenTermInSymbolNamesRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow the case-insensitive substring "shape" in JavaScript, TypeScript, private, and JSX symbol names.',
    },
    messages: {
      forbiddenSymbolName:
        'Rename symbol "{{name}}" for its domain role; "shape" describes structure rather than ownership.',
    },
  },
  createOnce(context) {
    const reportForbiddenSymbolName = (/** @type {ESTree.Node & { name: string }} */ node) => {
      if (!containsForbiddenSymbolName(node.name)) return
      context.report({
        node,
        messageId: 'forbiddenSymbolName',
        data: { name: node.name },
      })
    }

    return {
      Identifier: reportForbiddenSymbolName,
      PrivateIdentifier: reportForbiddenSymbolName,
      JSXIdentifier: reportForbiddenSymbolName,
    }
  },
})
