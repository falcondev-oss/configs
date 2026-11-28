// @ts-check
import { definePlugin } from '@oxlint/plugins'

import { e2eLiteralLocatorNameRule } from './rules/e2e-literal-locator-name.js'
import { e2eQuarantineIssueRule } from './rules/e2e-quarantine-issue.js'
import { noCommentsRule } from './rules/no-comments.js'
import { noComputedJsxSlotChildrenRule } from './rules/no-computed-jsx-slot-children.js'
import { noEmptyJsxFragmentRule } from './rules/no-empty-jsx-fragment.js'
import { noModuleLetWriteInReactRule } from './rules/no-module-let-write-in-react.js'
import { noRawTimeReadRule } from './rules/no-raw-time-read.js'
import { noSingleUseHelperRule } from './rules/no-single-use-helper.js'
import { noSlotsInComputedRule } from './rules/no-slots-in-computed.js'
import { preferEffectRule } from './rules/prefer-effect.js'
import { requireDisableReasonRule } from './rules/require-disable-reason.js'

export default definePlugin({
  meta: { name: 'falcondev' },
  rules: {
    'e2e-literal-locator-name': e2eLiteralLocatorNameRule,
    'e2e-quarantine-issue': e2eQuarantineIssueRule,
    'no-comments': noCommentsRule,
    'no-computed-jsx-slot-children': noComputedJsxSlotChildrenRule,
    'no-empty-jsx-fragment': noEmptyJsxFragmentRule,
    'no-module-let-write-in-react': noModuleLetWriteInReactRule,
    'no-raw-time-read': noRawTimeReadRule,
    'no-single-use-helper': noSingleUseHelperRule,
    'no-slots-in-computed': noSlotsInComputedRule,
    'prefer-effect': preferEffectRule,
    'require-disable-reason': requireDisableReasonRule,
  },
})
