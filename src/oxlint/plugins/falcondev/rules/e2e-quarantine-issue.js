// @ts-check
import { defineRule } from '@oxlint/plugins'

/** @import { ESTree } from '@oxlint/plugins' */

const issueLink = /#\d+|github\.com\/[\w.-]+\/[\w.-]+\/issues\/\d+/

export const e2eQuarantineIssueRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Require an issue link in the `annotation` of a test tagged `@quarantine`, so every quarantined test points at the bug that keeps it out of default runs.',
    },
    messages: {
      issue:
        "Link the flaky-test bug in this `@quarantine` test's details, like `{ tag: '@quarantine', annotation: { type: 'issue', description: '#123' } }`. File the issue first if none exists.",
    },
  },
  createOnce(context) {
    const check = (/** @type {ESTree.Node} */ node, /** @type {string} */ text) => {
      if (!text.includes('@quarantine')) return
      /** @type {ESTree.Node | null} */ let call = node.parent
      while (call && call.type !== 'CallExpression') call = call.parent
      const annotated = call?.arguments.some(
        (argument) =>
          argument.type === 'ObjectExpression' &&
          argument.properties.some(
            (property) =>
              property.type === 'Property' &&
              property.key.type === 'Identifier' &&
              property.key.name === 'annotation' &&
              issueLink.test(context.sourceCode.getText(property.value)),
          ),
      )
      if (!annotated) context.report({ node, messageId: 'issue' })
    }
    return {
      Literal(node) {
        if (typeof node.value === 'string') check(node, node.value)
      },
      TemplateElement(node) {
        check(node, node.value.cooked ?? node.value.raw)
      },
    }
  },
})
