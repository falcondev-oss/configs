// @ts-check
import { defineRule } from '@oxlint/plugins'

const disableDirective = /^\s*(?:oxlint|eslint)-disable(?:-next-line|-line)?(?=\s|$)/u
const reason = /\s--\s+\S/u

export const requireDisableReasonRule = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Require a ` -- <reason>` on every oxlint and eslint disable directive, so the next reader knows why the rule does not apply.',
    },
    messages: {
      missingReason:
        'Fix the code instead of disabling the rule. If the rule really does not apply here, append ` -- <reason>` to this directive saying why, in one short clause.',
    },
  },
  createOnce(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (disableDirective.test(comment.value) && !reason.test(comment.value))
            context.report({ node: comment, messageId: 'missingReason' })
        }
      },
    }
  },
})
