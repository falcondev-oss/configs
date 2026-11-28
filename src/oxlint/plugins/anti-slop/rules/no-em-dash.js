// @ts-check
import { defineRule } from '@oxlint/plugins'

// An em dash inside code is always inside a string, template, JSX text or comment,
// so a single scan of the source text reaches every one of them. Requiring a word on
// both sides spares the bare `—` placeholder glyph, at the cost of missing an em dash
// that ends a wrapped comment line.
const emDashBetweenWords = /(?<=[\p{L}\p{N}][^\S\n]*)—(?=[^\S\n]*[\p{L}\p{N}])/gu

export const noEmDashRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow the em dash between two words on one line. A bare em dash used as a placeholder glyph is allowed.',
    },
    messages: {
      emDash:
        'Replace this em dash with a comma, a colon, or a full stop. Em dashes between words are an AI tell.',
    },
  },
  createOnce(context) {
    return {
      Program() {
        const { text } = context.sourceCode
        for (const match of text.matchAll(emDashBetweenWords)) {
          context.report({
            messageId: 'emDash',
            node: { range: [match.index, match.index + 1] },
          })
        }
      },
    }
  },
})
