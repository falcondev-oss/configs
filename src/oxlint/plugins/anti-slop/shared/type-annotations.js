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

/**
 * The name of a local type alias that `type` refers to without type arguments.
 * @param {ESTree.TSType} type
 * @returns {string | null}
 */
export function referencedAliasName(type) {
  if (type.type === 'TSParenthesizedType') return referencedAliasName(type.typeAnnotation)
  if (type.type !== 'TSTypeReference' || type.typeName.type !== 'Identifier') return null
  return type.typeArguments === null ||
    type.typeArguments === undefined ||
    type.typeArguments.params.length === 0
    ? type.typeName.name
    : null
}
