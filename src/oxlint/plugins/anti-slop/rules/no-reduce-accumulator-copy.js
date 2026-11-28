// @ts-check
// Adapted from @nkzw/oxlint-config (MIT), see ../LICENSE.
/** @import { ESTree, SourceCode, Variable } from '@oxlint/plugins' */
import { defineRule } from '@oxlint/plugins'

import {
  arrayMethodTarget,
  constInitializer,
  isKnownArrayExpression,
  resolveArrayBinding,
  unwrapArrayExpression,
} from '../shared/array-method.js'

const arrayCopies = new Set(['concat', 'slice', 'toSpliced', 'toSorted', 'toReversed', 'with'])

/**
 * @typedef {{
 *   accumulator: ESTree.BindingIdentifier
 *   callback: ESTree.ArrowFunctionExpression | ESTree.Function
 *   initialValue: ESTree.Argument | undefined
 * }} Reducer
 */

/**
 * @param {ESTree.Node} node
 * @returns {Reducer | null}
 */
function enclosingReducer(node) {
  let parent = node.parent
  while (parent !== null) {
    if (parent.type === 'FunctionDeclaration') {
      return null
    }
    if (parent.type === 'ArrowFunctionExpression' || parent.type === 'FunctionExpression') {
      const callback = parent
      /** @type {ESTree.Node | null} */
      let owner = callback.parent
      while (owner !== null && unwrapArrayExpression(owner) === callback) {
        owner = owner.parent
      }
      if (owner?.type !== 'CallExpression') {
        return null
      }
      const method = arrayMethodTarget(owner.callee)
      const firstArgument = owner.arguments[0]
      if (
        method === null ||
        (method.name !== 'reduce' && method.name !== 'reduceRight') ||
        owner.arguments.length > 2 ||
        firstArgument === undefined ||
        unwrapArrayExpression(firstArgument) !== callback
      ) {
        return null
      }
      const firstParameter = callback.params[0]
      const accumulator =
        firstParameter?.type === 'AssignmentPattern' ? firstParameter.left : firstParameter
      if (accumulator?.type !== 'Identifier') {
        return null
      }
      return { accumulator, callback, initialValue: owner.arguments[1] }
    }
    parent = parent.parent
  }
  return null
}

/**
 * @param {SourceCode} sourceCode
 * @param {ESTree.Node} node
 * @param {Variable} accumulator
 * @param {Set<Variable>} [visited]
 * @returns {boolean}
 */
function referencesAccumulator(sourceCode, node, accumulator, visited = new Set()) {
  const variable = resolveArrayBinding(sourceCode, node)
  if (variable === null || visited.has(variable)) {
    return false
  }
  if (variable === accumulator) {
    return true
  }
  visited.add(variable)
  if (variable.references.some((reference) => reference.isWrite() && !reference.init)) {
    return false
  }
  const init = constInitializer(variable)
  return init !== null && referencesAccumulator(sourceCode, init, accumulator, visited)
}

/**
 * @param {SourceCode} sourceCode
 * @param {ESTree.Node} node
 * @param {'Object' | 'Array'} name
 * @returns {boolean}
 */
function isGlobalCopyOwner(sourceCode, node, name) {
  const unwrapped = unwrapArrayExpression(node)
  if (unwrapped.type !== 'Identifier' || unwrapped.name !== name) {
    return false
  }
  const variable = resolveArrayBinding(sourceCode, unwrapped)
  return variable === null || variable.defs.length === 0
}

/** Reject non-spread copies of reducer accumulators; pair with oxc/no-accumulating-spread. */
export const noReduceAccumulatorCopyRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow copying growing reducer accumulators with Object.assign, Array.from, or array copy methods.',
    },
    messages: {
      accumulatorCopy:
        'Do not copy the reducer accumulator on every iteration; growing copies can cause quadratic work. Mutate a fresh, locally owned accumulator and return it, or use an iterator pipeline/flatMap.',
    },
  },
  createOnce(context) {
    return {
      CallExpression(node) {
        const method = arrayMethodTarget(node.callee)
        if (
          !method ||
          (method.name !== 'assign' && method.name !== 'from' && !arrayCopies.has(method.name))
        ) {
          return
        }
        const reducer = enclosingReducer(node)
        if (reducer === null) {
          return
        }
        const accumulator = context.sourceCode
          .getDeclaredVariables(reducer.callback)
          .find((variable) =>
            variable.identifiers.some(
              (identifier) => identifier.start === reducer.accumulator.start,
            ),
          )
        if (accumulator === undefined) {
          return
        }
        /** @param {ESTree.Node} expression */
        const isAccumulator = (expression) =>
          referencesAccumulator(context.sourceCode, expression, accumulator)
        let copiesAccumulator = false
        if (
          method.name === 'assign' &&
          isGlobalCopyOwner(context.sourceCode, method.object, 'Object')
        ) {
          const target = node.arguments[0]
          copiesAccumulator =
            target !== undefined &&
            unwrapArrayExpression(target).type === 'ObjectExpression' &&
            node.arguments.slice(1).some(isAccumulator)
        } else if (
          method.name === 'from' &&
          isGlobalCopyOwner(context.sourceCode, method.object, 'Array')
        ) {
          const source = node.arguments[0]
          copiesAccumulator = source !== undefined && isAccumulator(source)
        } else if (arrayCopies.has(method.name)) {
          const initialValue = reducer.initialValue
          const arrayAccumulator =
            initialValue !== undefined && isKnownArrayExpression(context.sourceCode, initialValue)
          copiesAccumulator = arrayAccumulator && isAccumulator(method.object)
        }
        if (copiesAccumulator) {
          context.report({ messageId: 'accumulatorCopy', node })
        }
      },
    }
  },
})
