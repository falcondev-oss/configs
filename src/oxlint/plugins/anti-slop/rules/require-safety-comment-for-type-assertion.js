// @ts-check
import { defineRule } from '@oxlint/plugins'

/** @import { ESTree, SourceCode } from '@oxlint/plugins' */

/**
 * @typedef {ESTree.TSAsExpression | ESTree.TSTypeAssertion} TypeAssertion
 */

const commentOwnerKinds = new Set([
  'ExpressionStatement',
  'PropertyDefinition',
  'ReturnStatement',
  'ThrowStatement',
  'VariableDeclaration',
])

/**
 * @param {TypeAssertion} node
 * @returns {boolean}
 */
function isConstAssertion(node) {
  return (
    node.typeAnnotation.type === 'TSTypeReference' &&
    node.typeAnnotation.typeName.type === 'Identifier' &&
    node.typeAnnotation.typeName.name === 'const'
  )
}

/**
 * @param {SourceCode} sourceCode
 * @param {TypeAssertion} node
 * @returns {boolean}
 */
function hasSafetyComment(sourceCode, node) {
  /** @type {ESTree.Node} */ let current = node
  while (true) {
    if (
      sourceCode
        .getCommentsBefore(current)
        .some((comment) => comment.end <= node.start && /\bSAFETY\s*:/u.test(comment.value))
    ) {
      return true
    }
    if (commentOwnerKinds.has(current.type) || current.parent.type === 'Program') return false
    current = current.parent
  }
}

export const requireSafetyCommentForTypeAssertionRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Require a nearby SAFETY comment for every TypeScript type assertion except const assertions.',
    },
    messages: {
      missingSafetyComment:
        'This type assertion has no `SAFETY:` justification. State the checked invariant immediately before the assertion or its containing statement.',
    },
  },
  createOnce(context) {
    const checkAssertion = (/** @type {TypeAssertion} */ node) => {
      if (isConstAssertion(node) || hasSafetyComment(context.sourceCode, node)) return
      context.report({ node, messageId: 'missingSafetyComment' })
    }

    return {
      TSAsExpression: checkAssertion,
      TSTypeAssertion: checkAssertion,
    }
  },
})
