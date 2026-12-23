# Interpolation and interpretation coverage

This matrix maps every production `ccdLabelSubstitutor` call site in the toolkit to a browser test. The component suite mounts the real toolkit templates. The shared baseline suite covers direct field combinations useful for comparing the current directive with the proposed `rpxTranslate` plus `ccd-interpolate` pipeline.

The current directive defaults to `label` and `hint_text`. Search Result explicitly passes `['value']`. Assertions that retain a `${...}` value are intentional: they capture the current call-site contract before the directive is removed.

| Toolkit component | Production call sites | Playwright coverage | Coverage focus |
|---|---|---|---|
| `CaseEditFormComponent` | `case-edit-form.html:4` | [Case Edit Form test](https://github.com/hmcts/ccd-case-ui-toolkit/blob/EXUI-5388-interpolation-baseline/playwright_tests/tests/interpolation-component-coverage.positive.spec.ts#L27) | Form-backed label and hint interpolation; current value handling in the edit control. |
| `CaseEditSubmitComponent` | `case-edit-submit.html:34,68,74` | [Case Edit Submit test](https://github.com/hmcts/ccd-case-ui-toolkit/blob/EXUI-5388-interpolation-baseline/playwright_tests/tests/interpolation-component-coverage.positive.spec.ts#L36) | Check-your-answers, simple summary, compound summary, form/context precedence and interpolated submit text. |
| `CaseHistoryComponent` | `case-history.component.html:47` | [Case History test](https://github.com/hmcts/ccd-case-ui-toolkit/blob/EXUI-5388-interpolation-baseline/playwright_tests/tests/interpolation-component-coverage.positive.spec.ts#L49) | Event-history field label interpretation and rendered value. |
| `CaseFullAccessViewComponent` | `case-full-access-view.component.html:71` | [Manage Cases case-viewer test](https://github.com/hmcts/rpx-xui-webapp/blob/EXUI-5388-interpolation-baseline/playwright_tests_new/integration/test/ccdToolkit/interpolation.baseline.positive.spec.ts#L19) | Real consumer case-viewer labels, deep case fields, cloned fields and English/Welsh switching. |
| `ReadComplexFieldRawComponent` | `read-complex-field-raw.html:3` | [Raw complex field test](https://github.com/hmcts/ccd-case-ui-toolkit/blob/EXUI-5388-interpolation-baseline/playwright_tests/tests/interpolation-component-coverage.positive.spec.ts#L86) | Check-your-answers/raw complex rendering and child label/value behaviour. |
| `ReadComplexFieldTableComponent` | `read-complex-field-table.html:6` | [Complex table test](https://github.com/hmcts/ccd-case-ui-toolkit/blob/EXUI-5388-interpolation-baseline/playwright_tests/tests/interpolation-component-coverage.positive.spec.ts#L77) | Default/table complex rendering and child label/value behaviour. |
| `WriteComplexFieldComponent` | `write-complex-field.html:10,17` | [Complex write test](https://github.com/hmcts/ccd-case-ui-toolkit/blob/EXUI-5388-interpolation-baseline/playwright_tests/tests/interpolation-component-coverage.positive.spec.ts#L66) | Both read-only and editable child branches, including labels and hints. |
| `LabelFieldComponent` | `label-field.html:1` | [Label field test](https://github.com/hmcts/ccd-case-ui-toolkit/blob/EXUI-5388-interpolation-baseline/playwright_tests/tests/interpolation-component-coverage.positive.spec.ts#L58) | Label interpolation followed by Welsh translation. |
| `SearchResultComponent` | `search-result.component.html:70,77,108,115` | [Search Result tests](https://github.com/hmcts/ccd-case-ui-toolkit/blob/EXUI-5388-interpolation-baseline/playwright_tests/tests/interpolation-component-coverage.positive.spec.ts#L95) | All four call sites: first/non-first columns in both toolkit and consumer sorting branches, including draft rows and values. |

## Cross-component baseline coverage

[Shared interpolation baseline](https://github.com/hmcts/ccd-case-ui-toolkit/blob/EXUI-5388-interpolation-baseline/playwright_tests/tests/interpolation-baseline.positive.spec.ts) covers labels, hints and values; deep `data.Person.Address.Postcode` paths; collection values; cloned fields; disabled controls; missing placeholders; no-cache placeholders; and English/Welsh translation order.

The matrix covers 15 production call sites across 9 components.

## Validation status

- Toolkit component coverage: **9 passed**.
- Shared interpolation baseline: **2 passed**.
- Toolkit Playwright typecheck and ESLint: **passed**.
- Manage Cases critical Playwright typecheck: **passed**.
- Manage Cases browser execution remains pending because `STAFF_ADMIN_USERNAME` and `STAFF_ADMIN_PASSWORD` were unavailable in the test environment.
