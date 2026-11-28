// @ts-check
import { defineRule } from '@oxlint/plugins'

/** @import { ESTree } from '@oxlint/plugins' */

const compiledName = /^(?:use[A-Z0-9]|[A-Z])/

export const noModuleLetWriteInReactRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow writing a module-level `let` inside a component or hook. React Compiler 1.0 replaces a `const` copy of such a variable with the variable itself, so the copy reads the value written after it.',
    },
    messages: {
      write:
        'React Compiler miscompiles writes to the module-level `let {{name}}` inside components and hooks. Keep the value in a `const` holder object instead, e.g. `const {{name}}State = { current: ... }`.',
    },
  },
  createOnce(context) {
    const moduleLets = /** @type {Set<string>} */ (new Set())
    const report = (/** @type {ESTree.Node} */ node, /** @type {ESTree.Node} */ target) => {
      if (target.type !== 'Identifier' || !moduleLets.has(target.name)) return
      if (!isInsideCompiledFunction(node)) return
      context.report({ node, messageId: 'write', data: { name: target.name } })
    }
    return {
      Program(node) {
        moduleLets.clear()
        for (const statement of node.body) {
          const declaration =
            statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement
          if (declaration?.type !== 'VariableDeclaration' || declaration.kind !== 'let') continue
          for (const declarator of declaration.declarations)
            if (declarator.id.type === 'Identifier') moduleLets.add(declarator.id.name)
        }
      },
      AssignmentExpression(node) {
        report(node, node.left)
      },
      UpdateExpression(node) {
        report(node, node.argument)
      },
    }
  },
})

/**
 * @param {ESTree.Node} node
 */
function isInsideCompiledFunction(node) {
  /** @type {ESTree.Node | undefined} */ let outermost
  for (let parent = node.parent; parent; parent = parent.parent)
    if (
      parent.type === 'FunctionDeclaration' ||
      parent.type === 'FunctionExpression' ||
      parent.type === 'ArrowFunctionExpression'
    )
      outermost = parent
  if (!outermost) return false
  const name = functionName(outermost)
  return name !== undefined && compiledName.test(name)
}

/**
 * @param {ESTree.Node} fn
 * @returns {string | undefined}
 */
function functionName(fn) {
  if (fn.type === 'FunctionDeclaration') return fn.id?.name
  let parent = fn.parent
  while (parent?.type === 'CallExpression') parent = parent.parent
  if (parent?.type === 'VariableDeclarator' && parent.id.type === 'Identifier')
    return parent.id.name
  if (parent?.type === 'ExportDefaultDeclaration') return 'Default'
}
