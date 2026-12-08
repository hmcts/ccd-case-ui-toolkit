import { CaseField } from '../../projects/ccd-case-ui-toolkit/src/public-api';

const read = (id: string, type: string, value: unknown, properties = {}) => Object.assign(new CaseField(), {
  id, label: id, display_context: 'READONLY', field_type: { id: type, type }, ...properties, value
});
const options = [{ code: 'one', label: 'First choice' }, { code: 'two', label: 'Second choice' }];

export const fieldBoundaryFields = [
  read('money-positive', 'MoneyGBP', '123456'),
  read('money-zero', 'MoneyGBP', '0'),
  read('money-negative', 'MoneyGBP', '-123'),
  read('money-invalid', 'MoneyGBP', 'not-money'),
  read('money-empty', 'MoneyGBP', null),
  read('date-read', 'Date', '2024-02-29'),
  read('date-time-read', 'DateTime', '2024-06-15T13:05:09'),
  read('date-empty', 'Date', null),
  read('dynamic-read', 'DynamicList', 'two', { list_items: options }),
  read('dynamic-persisted', 'DynamicList', { list_items: options, value: { code: 'one', label: 'Stale label' } }),
  read('dynamic-unknown', 'DynamicList', 'missing', { list_items: options }),
  read('dynamic-multi-read', 'DynamicMultiSelectList', [{ code: 'two', label: 'Stale label' }], { list_items: options }),
  read('dynamic-multi-formatted', 'DynamicMultiSelectList', null, { list_items: options, formatted_value: { list_items: options, value: [{ code: 'one', label: 'Stale label' }] } }),
  read('rich-read', 'RichTextArea', '<h2>Formatted heading</h2><p data-indent="2"><strong>Important</strong> <em>detail</em></p><ol start="3" type="a"><li>Third item</li></ol>'),
  read('rich-unsafe', 'RichTextArea', '<p onclick="window.richTextExecuted=true" style="color:red" data-indent="99">Safe remainder</p><script>window.richTextExecuted=true</script><iframe srcdoc="unsafe"></iframe><a href="javascript:window.richTextExecuted=true">Link text</a>'),
  read('text-escaped', 'Text', '<strong>Literal content</strong>'),
  read('textarea-lines', 'TextArea', 'First line\nSecond line')
];

export function buildUnavailableDateFields() {
  function hearingDates(id: string, label: string, dateType: string, dates: Record<string, string>) {
    const dateFields = [
      read('unavailableDateType', 'Text', null, { label: 'Date type' }),
      read('fromDate', 'Date', null, { label: 'From date', show_condition: 'unavailableDateType="DATE_RANGE"' }),
      read('toDate', 'Date', null, { label: 'To date', show_condition: 'unavailableDateType="DATE_RANGE"' }),
      read('date', 'Date', null, { label: 'Single date', show_condition: 'unavailableDateType="SINGLE_DATE"' })
    ];
    const value = [{ id: 'item-1', value: { unavailableDateType: dateType, ...dates } }];
    const collection = read('smallClaimUnavailableDate', 'Collection', value, {
      label: 'Unavailable dates',
      field_type: {
        id: 'Collection', type: 'Collection',
        collection_field_type: { id: 'UnavailableDate', type: 'Complex', complex_fields: dateFields }
      }
    });
    return read(id, 'Complex', { smallClaimUnavailableDate: value }, {
      label, field_type: { id: 'Complex', type: 'Complex', complex_fields: [collection] }
    });
  }

  return [
    hearingDates('applicant1DQSmallClaimHearing', 'Applicant', 'SINGLE_DATE', {
      date: '2026-02-07', fromDate: '2026-02-03', toDate: '2026-02-04'
    }),
    hearingDates('respondent1DQHearingSmallClaim', 'Respondent', 'DATE_RANGE', {
      date: '2026-03-07', fromDate: '2026-03-03', toDate: '2026-03-04'
    })
  ];
}
