// @ts-check
import { defineRule } from '@oxlint/plugins'

/** @import { ESTree } from '@oxlint/plugins' */

/**
 * @typedef {ESTree.Function | ESTree.ArrowFunctionExpression} FunctionNode
 */
/**
 * @typedef {Readonly<Record<string, readonly string[]>>} VisitorKeys
 */

export const noSingleUseHelperRule = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Disallow local functions that are called from exactly one place.',
    },
    messages: {
      singleUseHelper:
        '`{{name}}` has a single call site and a straight enough body (complexity {{complexity}}), so the extraction only adds a jump. Inline it at the call site.',
      singleUseValue:
        '`{{name}}` takes no arguments and has a single call site, so it is a value behind parentheses. Make it a `const`, or inline it at the call site if it must stay lazy.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          maxComplexity: { type: 'integer', minimum: 1 },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{ maxComplexity: 1 }],
  },
  createOnce(context) {
    return {
      Program() {
        const { scopeManager, visitorKeys } = context.sourceCode
        const [options] = context.options
        const configured =
          typeof options === 'object' && options !== null && !Array.isArray(options)
            ? options.maxComplexity
            : undefined
        const maxComplexity = typeof configured === 'number' ? configured : 1
        for (const scope of scopeManager.scopes) {
          for (const variable of scope.variables) {
            if (/^[A-Z]/u.test(variable.name) || /^use[A-Z]/u.test(variable.name)) continue
            if (variable.defs.length !== 1) continue
            const [definition] = variable.defs
            if (!definition) continue

            /** @type {FunctionNode | undefined} */ const fn =
              definition.type === 'FunctionName'
                ? definition.node.type === 'FunctionDeclaration'
                  ? definition.node
                  : undefined
                : definition.type === 'Variable' &&
                    definition.node.type === 'VariableDeclarator' &&
                    definition.parent?.type === 'VariableDeclaration' &&
                    definition.parent.kind === 'const' &&
                    (definition.node.init?.type === 'ArrowFunctionExpression' ||
                      definition.node.init?.type === 'FunctionExpression')
                  ? definition.node.init
                  : undefined
            if (!fn || fn.async || fn.generator) continue

            if (fn.returnType?.typeAnnotation?.type === 'TSTypePredicate') continue

            if (
              fn.type !== 'ArrowFunctionExpression' &&
              fn.body &&
              containsCallerContext(fn.body, visitorKeys)
            )
              continue

            const owner =
              definition.node.type === 'VariableDeclarator'
                ? definition.node.parent
                : definition.node
            const { parent } = owner
            if (
              parent?.type === 'ExportNamedDeclaration' ||
              parent?.type === 'ExportDefaultDeclaration'
            )
              continue

            let callSites = 0
            for (const reference of variable.references) {
              if (reference.isWrite()) {
                if (!reference.init) {
                  callSites = -1
                  break
                }
                continue
              }
              const { identifier } = reference
              if (
                identifier.start >= definition.node.start &&
                identifier.end <= definition.node.end
              ) {
                callSites = -1
                break
              }

              /** @type {ESTree.Node} */ let node = identifier
              let { parent: referenceParent } = node
              while (referenceParent?.type === 'ParenthesizedExpression') {
                node = referenceParent
                referenceParent = referenceParent.parent
              }
              if (referenceParent?.type !== 'CallExpression' || referenceParent.callee !== node) {
                callSites = -1
                break
              }

              callSites += 1
              if (callSites > 1) break
            }
            if (callSites !== 1) continue

            let hasExpressionBody = false
            if (!fn.body) {
              hasExpressionBody = false
            } else if (fn.body.type === 'BlockStatement') {
              const [statement] = fn.body.body
              hasExpressionBody =
                statement?.type === 'ReturnStatement' && statement.argument !== null
            } else {
              hasExpressionBody = true
            }
            if (fn.params.length === 0 && hasExpressionBody) {
              context.report({
                node: definition.name,
                messageId: 'singleUseValue',
                data: { name: variable.name },
              })
              continue
            }

            const tally = { branches: 0, returns: 0 }
            if (fn.body) tallyControlFlow(fn.body, visitorKeys, tally)
            const complexity = 1 + tally.branches + Math.max(0, tally.returns - 1)
            if (complexity > maxComplexity) continue

            context.report({
              node: definition.name,
              messageId: 'singleUseHelper',
              data: { name: variable.name, complexity: String(complexity) },
            })
          }
        }
      },
    }
  },
})

// Only statement control flow makes inlining require restructuring.
const branchingNodeTypes = new Set([
  'IfStatement',
  'ForStatement',
  'ForInStatement',
  'ForOfStatement',
  'WhileStatement',
  'DoWhileStatement',
  'CatchClause',
])

/**
 * @param {ESTree.Node} node
 * @param {VisitorKeys} visitorKeys
 * @param {{ branches: number; returns: number }} tally
 * @returns {void}
 */
function tallyControlFlow(node, visitorKeys, tally) {
  if (branchingNodeTypes.has(node.type)) tally.branches += 1
  if (node.type === 'SwitchCase' && node.test) tally.branches += 1
  if (node.type === 'ReturnStatement') tally.returns += 1

  const record = /** @type {Readonly<Record<string, unknown>>} */ (/** @type {unknown} */ (node))
  const keys = visitorKeys[node.type] ?? []
  for (const key of keys) {
    const value = record[key]
    const children = Array.isArray(value) ? value : [value]
    for (const child of children) {
      if (isNode(child)) tallyControlFlow(child, visitorKeys, tally)
    }
  }
}

/**
 * @param {ESTree.Node} node
 * @param {VisitorKeys} visitorKeys
 * @returns {boolean}
 */
function containsCallerContext(node, visitorKeys) {
  if (node.type === 'ThisExpression') return true
  if (node.type === 'Identifier' && node.name === 'arguments') return true

  const record = /** @type {Readonly<Record<string, unknown>>} */ (/** @type {unknown} */ (node))
  const keys = visitorKeys[node.type] ?? []
  for (const key of keys) {
    const value = record[key]
    const children = Array.isArray(value) ? value : [value]
    for (const child of children) {
      if (
        !isNode(child) ||
        child.type === 'FunctionDeclaration' ||
        child.type === 'FunctionExpression'
      )
        continue
      if (containsCallerContext(child, visitorKeys)) return true
    }
  }
  return false
}

/**
 * @param {unknown} value
 * @returns {value is ESTree.Node}
 */
function isNode(value) {
  return (
    typeof value === 'object' && value !== null && 'type' in value && typeof value.type === 'string'
  )
}
