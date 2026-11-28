// @ts-check
import { defineRule } from '@oxlint/plugins'

/** @import { ESTree } from '@oxlint/plugins' */

const directive =
  /^[\s*]*(?:(?:oxlint|eslint)-(?:disable|enable)|(?:fallow|prettier|oxfmt)-ignore|(?:v8|c8|istanbul) ignore\b|SAFETY:|@ts-(?:expect-error|ignore|nocheck|check)\b|\/\s*<reference\s|[#@]__(?:PURE|NO_SIDE_EFFECTS)__|@(?:deprecated|public|internal|license|preserve|vite-ignore|vitest-environment|jsx|jsxImportSource|jsxRuntime|jsxFrag)\b)/u
const marker = /^\s*!/u

export const noCommentsRule = defineRule({
  meta: {
    type: 'suggestion',
    fixable: 'code',
    docs: {
      description:
        'Disallow comments other than tool directives, `// SAFETY:` reasons for a type assertion and `// !` markers for temporary code. Names, types and tests document the code; context for reviewers belongs in the PR description.',
    },
    messages: {
      comment:
        'Delete this comment. Say it in the code instead: a better name, a type, a test. Context for reviewers belongs in the PR description.',
    },
  },
  createOnce(context) {
    /** @type {ESTree.JSXExpressionContainer[]} */ let emptyJsxContainers = []
    return {
      'Program': function () {
        emptyJsxContainers = []
      },
      'JSXExpressionContainer': function (node) {
        if (node.expression.type === 'JSXEmptyExpression') emptyJsxContainers.push(node)
      },
      'Program:exit': function () {
        const { text } = context.sourceCode
        let inMarker = false
        /** @type {ESTree.Comment | undefined} */ let previous
        for (const comment of context.sourceCode.getAllComments()) {
          const continuesBlock =
            comment.type === 'Line' &&
            previous?.type === 'Line' &&
            comment.loc.start.line === previous.loc.end.line + 1
          inMarker = marker.test(comment.value) || (inMarker && continuesBlock)
          previous = comment
          if (inMarker || directive.test(comment.value)) continue

          const container = emptyJsxContainers.find(
            ({ range }) => range[0] < comment.range[0] && comment.range[1] < range[1],
          )
          context.report({
            node: comment,
            messageId: 'comment',
            fix: (fixer) => {
              const range = removalRange(text, (container ?? comment).range)
              // JSX drops an empty container with nothing in its place
              return fixer.replaceTextRange(range, container ? '' : replacement(text, range))
            },
          })
        }
      },
    }
  },
})

/**
 * @param {string} text
 * @param {[number, number]} param1
 * @returns {[number, number]}
 */
function removalRange(text, [start, end]) {
  const lineStart = text.lastIndexOf('\n', start - 1) + 1
  const newline = text.indexOf('\n', end)
  const lineEnd = newline === -1 ? text.length : newline
  const before = text.slice(lineStart, start)
  const after = text.slice(end, lineEnd)
  if (before.trim() === '' && after.trim() === '')
    return [lineStart, Math.min(lineEnd + 1, text.length)]
  if (before.trim() === '') return [start, end + after.length - after.trimStart().length]
  return [start - (before.length - before.trimEnd().length), end]
}

/**
 * What replaces a removed inline comment, so the code around it keeps its meaning: a line break
 * where the comment held one (automatic semicolon insertion after `return` depends on it), a space
 * where it was the only separator (`return/* c *\/1` must not become `return1`).
 * @param {string} text
 * @param {[number, number]} range
 * @returns {string}
 */
function replacement(text, [start, end]) {
  const wholeLines =
    (start === 0 || text[start - 1] === '\n') && (end === text.length || text[end - 1] === '\n')
  if (wholeLines) return ''
  if (/[\n\r\u{2028}\u{2029}]/u.test(text.slice(start, end))) return '\n'
  return /\S/u.test(text[start - 1] ?? '') && /\S/u.test(text[end] ?? '') ? ' ' : ''
}
