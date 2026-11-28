// @ts-check
import { eslintCompatPlugin } from '@oxlint/plugins'

import { noEmDashRule } from './rules/no-em-dash.js'
import { noModuleMockingRule } from './rules/no-module-mocking.js'
import { noRuntimeTypeofRule } from './rules/no-runtime-typeof.js'
import { noForbiddenTermInSymbolNamesRule } from './rules/no-shape-in-symbol-names.js'
import { noUnknownParametersRule } from './rules/no-unknown-parameters.js'
import { requireSafetyCommentForTypeAssertionRule } from './rules/require-safety-comment-for-type-assertion.js'

const antiSlopPlugin = eslintCompatPlugin({
  meta: { name: 'anti-slop' },
  rules: {
    'no-em-dash': noEmDashRule,
    'no-module-mocking': noModuleMockingRule,
    'no-runtime-typeof': noRuntimeTypeofRule,
    'no-shape-in-symbol-names': noForbiddenTermInSymbolNamesRule,
    'no-unknown-parameters': noUnknownParametersRule,
    'require-safety-comment-for-type-assertion': requireSafetyCommentForTypeAssertionRule,
  },
})

export default antiSlopPlugin
