// @ts-check
/** @import { ESTree } from '@oxlint/plugins' */

/**
 * The type annotation of a function parameter, looking through parameter properties, rest
 * elements and defaults.
 * @param {ESTree.ParamPattern} parameter
 * @returns {ESTree.TSTypeAnnotation | null | undefined}
 */
export function parameterAnnotation(parameter) {
  if (parameter.type === 'TSParameterProperty') {
    return parameterAnnotation(parameter.parameter)
  }
  if (parameter.type === 'RestElement') {
    return parameter.typeAnnotation ?? parameterAnnotation(parameter.argument)
  }
  if (parameter.type === 'AssignmentPattern') {
    return parameter.typeAnnotation ?? parameter.left.typeAnnotation
  }
  return parameter.typeAnnotation
}
