// @ts-check
import { defineRule } from '@oxlint/plugins'

/** @import { ESTree, SourceCode, Variable } from '@oxlint/plugins' */
import { resolveVariable } from '../shared/scope.js'

const moduleMockMethods = new Set(['doMock', 'mock', 'unstable_mockModule'])

/**
 * @param {ESTree.Node} node
 * @returns {string | null}
 */
function importedName(node) {
  if (node.type !== 'ImportSpecifier') return null
  return node.imported.type === 'Identifier' ? node.imported.name : node.imported.value
}

/**
 * @param {SourceCode} sourceCode
 * @param {ESTree.Expression} expression
 * @returns {expression is ESTree.IdentifierReference}
 */
function isTestFrameworkObject(sourceCode, expression) {
  if (expression.type !== 'Identifier') return false
  if (
    (expression.name === 'vi' || expression.name === 'jest') &&
    sourceCode.isGlobalReference(expression)
  ) {
    return true
  }

  const variable = resolveVariable(sourceCode, expression)
  if (variable === null || variable.defs.length === 0) {
    return expression.name === 'vi' || expression.name === 'jest'
  }
  return variable.defs.some((definition) => {
    if (definition.type !== 'ImportBinding' || definition.parent?.type !== 'ImportDeclaration') {
      return false
    }
    const source = definition.parent.source.value
    const name = importedName(definition.node)
    return (source === 'vitest' && name === 'vi') || (source === '@jest/globals' && name === 'jest')
  })
}

/**
 * @param {SourceCode} sourceCode
 * @param {ESTree.Expression} callee
 * @returns {boolean}
 */
function moduleMockCall(sourceCode, callee) {
  if (!('property' in callee) || !('object' in callee) || !('computed' in callee)) return false
  if (!isTestFrameworkObject(sourceCode, callee.object)) return false
  const property = callee.property
  const method = callee.computed
    ? property.type === 'Literal' && typeof property.value === 'string'
      ? property.value
      : null
    : property.type === 'Identifier'
      ? property.name
      : null
  return method !== null && moduleMockMethods.has(method)
}

export const noModuleMockingRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow Vitest and Jest module mocking; tests must replace dependencies through real interfaces.',
    },
    messages: {
      moduleMock:
        'Replace module mocking with dependency injection through a real interface, service layer, or faithful test implementation.',
    },
  },
  createOnce(context) {
    return {
      CallExpression(node) {
        if (node.callee.type === 'Super' || node.callee.type === 'V8IntrinsicExpression') return
        if (moduleMockCall(context.sourceCode, node.callee)) {
          context.report({ node, messageId: 'moduleMock' })
        }
      },
    }
  },
})
