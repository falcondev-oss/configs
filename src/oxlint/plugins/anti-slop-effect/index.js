// @ts-check
import { eslintCompatPlugin } from '@oxlint/plugins'

import { noServiceConstructorImportsRule } from './rules/no-service-constructor-imports.js'

const antiSlopEffectPlugin = eslintCompatPlugin({
  meta: { name: 'anti-slop-effect' },
  rules: {
    'no-service-constructor-imports': noServiceConstructorImportsRule,
  },
})

export default antiSlopEffectPlugin
