// @ts-check
import { defineRule } from '@oxlint/plugins'
/** @import { ESTree } from '@oxlint/plugins' */
import { parameterAnnotation } from '../shared/type-annotations.js'

/**
 * @typedef {ESTree.ParamPattern} Parameter
 */
/**
 * @typedef {| ESTree.ArrowFunctionExpression
 *   | ESTree.Function
 *   | ESTree.TSCallSignatureDeclaration
 *   | ESTree.TSConstructSignatureDeclaration
 *   | ESTree.TSConstructorType
 *   | ESTree.TSFunctionType
 *   | ESTree.TSMethodSignature} ParameterOwner
 */

/**
 * @param {Parameter} parameter
 * @param {string} sourceText
 * @returns {string}
 */
function parameterName(parameter, sourceText) {
  if (parameter.type === 'TSParameterProperty') {
    return parameterName(parameter.parameter, sourceText)
  }
  if (parameter.type === 'AssignmentPattern') {
    return parameterName(parameter.left, sourceText)
  }
  if (parameter.type === 'RestElement') {
    return parameterName(parameter.argument, sourceText)
  }
  return parameter.type === 'Identifier'
    ? parameter.name
    : sourceText.replace(/\s*:\s*unknown\s*$/u, '')
}

/**
 * The rejection handler of `.catch(fn)` or `.then(_, fn)`: `typescript/use-unknown-in-catch-callback-variable` requires its `unknown`.
 * @param {ParameterOwner} node
 */
function isRejectionHandler(node) {
  const { parent } = node
  if (parent?.type !== 'CallExpression' || parent.callee.type !== 'MemberExpression') return false
  const { property } = parent.callee
  if (property.type !== 'Identifier') return false
  const index = parent.arguments.indexOf(/** @type {ESTree.Expression} */ (node))
  return (property.name === 'catch' && index === 0) || (property.name === 'then' && index === 1)
}

export const noUnknownParametersRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow explicitly unknown function parameters except `cause` and promise rejection handlers; decode unknown input at its I/O boundary instead.',
    },
    messages: {
      unknownParameter:
        'Parameter `{{parameter}}` leaves input unparsed. Accept a named domain type; run the expected schema or parser at the I/O boundary before calling this function.',
    },
  },
  createOnce(context) {
    const checkParameters = (/** @type {ParameterOwner} */ node) => {
      if (isRejectionHandler(node)) return
      for (const parameter of node.params) {
        const annotation = parameterAnnotation(parameter)
        if (annotation?.typeAnnotation.type !== 'TSUnknownKeyword') continue
        const name = parameterName(parameter, context.sourceCode.getText(parameter))
        if (name === 'cause') continue
        context.report({
          node: annotation.typeAnnotation,
          messageId: 'unknownParameter',
          data: { parameter: name },
        })
      }
    }

    return {
      ArrowFunctionExpression: checkParameters,
      FunctionDeclaration: checkParameters,
      FunctionExpression: checkParameters,
      TSCallSignatureDeclaration: checkParameters,
      TSConstructSignatureDeclaration: checkParameters,
      TSConstructorType: checkParameters,
      TSDeclareFunction: checkParameters,
      TSEmptyBodyFunctionExpression: checkParameters,
      TSFunctionType: checkParameters,
      TSMethodSignature: checkParameters,
    }
  },
})
