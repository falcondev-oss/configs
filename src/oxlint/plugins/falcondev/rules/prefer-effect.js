// @ts-check
import { defineRule } from '@oxlint/plugins'

/** @import { ESTree } from '@oxlint/plugins' */

/**
 * @typedef {ESTree.Function | ESTree.ArrowFunctionExpression} FunctionNode
 */

// Calls that take a Promise-returning callback: tRPC/oRPC procedures and middleware, workflow
// `handle` and `step.do`, database `transaction` callbacks, and Effect's own `Effect.promise` /
// `Effect.tryPromise`.
const defaultBoundaryCalls = [
  'handle',
  'query',
  'transaction',
  'mutation',
  'subscription',
  'handler',
  'use',
  'do',
  'promise',
  'tryPromise',
]
// A function that takes a transaction only runs inside a transaction callback, a boundary:
// Prisma `TransactionClient`, Drizzle `PgTransaction`, Kysely and Knex `Transaction`, `Tx` aliases
const transactionType = /Transaction|Tx$/u
// `createWorkflow({ async run() {} })` and `Effect.tryPromise({ try: async () => ... })`
const boundaryProperties = new Map([
  ['run', 'createWorkflow'],
  ['try', 'tryPromise'],
])

export const preferEffectRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Require backend logic to be written with Effect instead of `async` functions and `new Promise`. Callbacks that a framework or `Effect.tryPromise` turns into a Promise are allowed, and so are functions that take a transaction.',
    },
    messages: {
      async:
        'Write backend logic with Effect, not `async`: return `Effect.gen(function* () { ... })` and `yield*` other Effects. Wrap a Promise API with `Effect.tryPromise` (or `Effect.promise` if it cannot reject), and run the Effect only at the framework boundary, for example with `ManagedRuntime.runPromise`. If a call of your own runs this callback as a Promise, add its name to the `boundaryCalls` option of `effect()`.',
      newPromise:
        'Do not build a `new Promise` in backend logic. Use `Effect.callback` for callback APIs, `Effect.sleep` for delays, and `Effect.tryPromise` to wrap a Promise API.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          boundaryCalls: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
  },
  createOnce(context) {
    /** @type {Set<string>} */ let boundaryCalls
    const checkFunction = (/** @type {FunctionNode} */ node) => {
      if (node.async && !isInsideBoundary(node, boundaryCalls))
        context.report({ node, messageId: 'async' })
    }
    return {
      before() {
        // SAFETY: oxlint validates the options against `schema`
        const options = /** @type {{ boundaryCalls?: string[] }} */ (context.options[0] ?? {})
        boundaryCalls = new Set([...defaultBoundaryCalls, ...(options.boundaryCalls ?? [])])
      },
      FunctionDeclaration: checkFunction,
      FunctionExpression: checkFunction,
      ArrowFunctionExpression: checkFunction,
      NewExpression(node) {
        if (node.callee.type === 'Identifier' && node.callee.name === 'Promise')
          context.report({ node, messageId: 'newPromise' })
      },
    }
  },
})

// Code nested in a boundary callback already runs in Promise land.
/**
 * @param {FunctionNode} node
 * @param {Set<string>} calls
 */
function isInsideBoundary(node, calls) {
  for (let /** @type {ESTree.Node | null} */ current = node; current; current = current.parent) {
    if (isFunction(current) && isBoundary(current, calls)) return true
  }
  return false
}

/**
 * @param {FunctionNode} node
 * @param {Set<string>} calls
 */
function isBoundary(node, calls) {
  if (node.params.some((param) => transactionType.test(parameterTypeName(param) ?? ''))) return true
  const { parent } = node
  if (parent.type === 'CallExpression')
    return parent.arguments.includes(node) && calls.has(calleeName(parent) ?? '')
  if (parent.type !== 'Property' || parent.key.type !== 'Identifier') return false
  const call = parent.parent.parent
  const callName = boundaryProperties.get(parent.key.name)
  return callName !== undefined && call?.type === 'CallExpression' && calleeName(call) === callName
}

/**
 * @param {ESTree.Node} node
 * @returns {node is FunctionNode}
 */
function isFunction(node) {
  return (
    node.type === 'FunctionDeclaration' ||
    node.type === 'FunctionExpression' ||
    node.type === 'ArrowFunctionExpression'
  )
}

// `tx: Prisma.TransactionClient` -> `TransactionClient`
/**
 * @param {ESTree.ParamPattern} param
 */
function parameterTypeName(param) {
  const pattern = param.type === 'AssignmentPattern' ? param.left : param
  if (!('typeAnnotation' in pattern) || !pattern.typeAnnotation) return
  const type = pattern.typeAnnotation.typeAnnotation
  if (type.type !== 'TSTypeReference') return
  const name = type.typeName
  if (name.type === 'Identifier') return name.name
  if (name.type === 'TSQualifiedName') return name.right.name
}

/**
 * @param {ESTree.CallExpression} param0
 */
function calleeName({ callee }) {
  if (callee.type === 'Identifier') return callee.name
  if (
    callee.type === 'MemberExpression' &&
    !callee.computed &&
    callee.property.type === 'Identifier'
  )
    return callee.property.name
}
