import eslintConfig from './src/eslint/index.js'

export default eslintConfig({
  unicorn: true,
})
  .append({ ignores: ['test/oxlint/fixture/'] })
  .append({
    // `@returns` carries the type in JavaScript, not prose
    files: ['src/oxlint/**', 'test/oxlint/**'],
    rules: { 'jsdoc/require-returns-description': 'off' },
  })
  .append({
    files: ['src/oxlint/plugins/**'],
    rules: {
      // AST helpers unwrap nested nodes, which reads clearer as recursion
      'unicorn/no-useless-recursion': 'off',
      // `.includes()` drops the narrowing of `node.type === 'A' || node.type === 'B'`
      'unicorn/prefer-includes-over-repeated-comparisons': 'off',
    },
  })
