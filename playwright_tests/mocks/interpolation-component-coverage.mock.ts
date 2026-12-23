import { FormControl, FormGroup } from '@angular/forms';
import { of } from 'rxjs';
import {
  CaseField,
  CaseType,
  FieldType,
  Jurisdiction
} from '../../projects/ccd-case-ui-toolkit/src';

const textType = (): FieldType => Object.assign(new FieldType(), {
  id: 'Text',
  type: 'Text'
});

const labelType = (): FieldType => Object.assign(new FieldType(), {
  id: 'Label',
  type: 'Label'
});

const complexType = (fields: CaseField[]): FieldType => Object.assign(new FieldType(), {
  id: 'Complex',
  type: 'Complex',
  complex_fields: fields
});

const createField = (
  id: string,
  label: string,
  value: any,
  fieldType: FieldType,
  hintText: string | null = null,
  displayContext = 'READONLY'
): CaseField => {
  const result = Object.assign(new CaseField(), {
    id,
    label,
    hint_text: hintText,
    display_context: displayContext,
    field_type: fieldType,
    metadata: false,
    hidden: false
  });
  result.value = value;
  return result;
};

const simpleContextField = (): CaseField => createField(
  'ContextName',
  'Context name',
  'Context value',
  textType()
);

const deepContextField = (): CaseField => {
  const postcode = createField('Postcode', 'Postcode', 'SW1A 1AA', textType());
  const address = createField('Address', 'Address', { Postcode: 'SW1A 1AA' }, complexType([postcode]));
  return createField('Person', 'Person', { Address: { Postcode: 'SW1A 1AA' } }, complexType([address]));
};

const createComplexField = (id: string, label: string, displayContext: string): CaseField => {
  const readOnlyChild = createField(
    `${id}-read-only`,
    'Read-only child for ${ContextName}',
    'Read-only value for ${ContextName}',
    textType(),
    'Read-only hint for ${ContextName}',
    'READONLY'
  );
  const editableChild = createField(
    `${id}-editable`,
    'Editable child for ${ContextName}',
    null,
    textType(),
    'Editable hint for ${ContextName}',
    'OPTIONAL'
  );
  const result = createField(id, label, {
    [`${id}-read-only`]: 'Read-only value for ${ContextName}',
    [`${id}-editable`]: 'Editable value for ${ContextName}'
  }, complexType([readOnlyChild, editableChild]), displayContext);
  result.show_summary_content_option = 2;
  return result;
};

export type InterpolationComponentCoverageFixture = {
  contextFields: CaseField[];
  formFields: CaseField[];
  form: FormGroup;
  complex: CaseField;
  label: CaseField;
  caseHistory: any;
  caseView: any;
  caseEdit: any;
  jurisdiction: Jurisdiction;
  caseType: CaseType;
  searchResult: any;
};

export function buildInterpolationComponentCoverageFixture(): InterpolationComponentCoverageFixture {
  const contextName = simpleContextField();
  const person = deepContextField();
  const formName = createField('FormName', 'Form name', 'Context form value', textType());

  const formField = createField(
    'component-edit-field',
    'Edit label for ${FormName}',
    'Edit value for ${FormName}',
    textType(),
    'Edit hint for ${FormName}',
    'OPTIONAL'
  );

  const submitCya = createField(
    'submit-cya',
    'CYA label for ${FormName}',
    'CYA value for ${FormName}',
    textType(),
    'CYA hint for ${FormName}',
    'READONLY'
  );
  submitCya.show_summary_change_option = true;

  const submitSummary = createField(
    'submit-summary',
    'Summary label for ${ContextName}',
    'Summary value for ${ContextName}',
    textType(),
    'Summary hint for ${ContextName}',
    'READONLY'
  );
  submitSummary.show_summary_content_option = 1;

  const submitComplex = createComplexField('submit-complex', 'Complex label for ${ContextName}', 'READONLY');
  // Keep the summary compound field deliberately empty: this targets the
  // case-edit-submit compound-row directive without introducing a nested form
  // control that the summary template does not provide.
  submitComplex.field_type.complex_fields = [];
  submitComplex.value = {};

  const contextFields = [contextName, formName, person];
  const form = new FormGroup({
    ContextName: new FormControl('Form context value'),
    FormName: new FormControl('Form value'),
    'component-edit-field': new FormControl('Edit value for ${FormName}'),
    'submit-cya': new FormControl('CYA value for ${FormName}'),
    'submit-summary': new FormControl('Summary value for ${ContextName}'),
    'submit-complex': new FormGroup({
      'submit-complex-read-only': new FormControl('Read-only value for ${ContextName}'),
      'submit-complex-editable': new FormControl('Editable value for ${ContextName}')
    })
  });
  (form.controls['submit-cya'] as any).caseField = submitCya;
  (form.controls['submit-summary'] as any).caseField = submitSummary;
  (form.controls['submit-complex'] as any).caseField = submitComplex;

  const historyField = createField(
    'history-field',
    'History label for ${ContextName}',
    'History value for ${ContextName}',
    textType(),
    'History hint for ${ContextName}',
    'READONLY'
  );
  const historyTab = {
    id: 'interpolation-history-tab',
    label: 'History tab for ${ContextName}',
    order: 1,
    fields: [historyField, contextName],
    show_condition: null
  };
  const jurisdiction: Jurisdiction = {
    id: 'TEST',
    name: 'Test',
    description: 'Test jurisdiction',
    caseTypes: []
  };
  const caseType: CaseType = {
    id: 'InterpolationCase',
    name: 'Interpolation case',
    description: 'Interpolation case type',
    events: [],
    states: [],
    case_fields: [],
    jurisdiction
  };
  const caseView = {
    case_id: '1234567890123456',
    case_type: caseType,
    state: { id: 'Open', name: 'Open' },
    channels: [],
    tabs: [historyTab],
    triggers: [],
    events: [],
    metadataFields: []
  };
  const caseHistory = {
    case_id: caseView.case_id,
    caseType: caseView.case_type,
    tabs: [historyTab],
    event: {
      id: 1,
      timestamp: '2024-01-01T00:00:00.000Z',
      summary: 'Summary',
      comment: 'Comment',
      event_id: 'interpolation-event',
      event_name: 'Interpolation event',
      state_id: 'Open',
      state_name: 'Open',
      user_id: 1,
      user_last_name: 'Tester',
      user_first_name: 'Playwright'
    }
  };

  const submitEventTrigger = {
    id: 'interpolation-event',
    name: 'Event for ${ContextName}',
    case_fields: [submitCya, submitSummary, submitComplex],
    wizard_pages: [],
    show_summary: true,
    show_event_notes: false,
    end_button_label: 'Submit for ${FormName}',
    can_save_draft: false
  };
  const submitPage = {
    id: 'interpolation-page',
    label: 'Interpolation page',
    order: 1,
    case_fields: [submitCya],
    parsedShowCondition: { match: () => true }
  };
  const caseEdit = {
    eventTrigger: submitEventTrigger,
    form: new FormGroup({
      data: form,
      event: new FormGroup({ summary: new FormControl(''), description: new FormControl('') })
    }),
    wizard: { pages: [submitPage], reverse: () => [submitPage] },
    caseDetails: caseView,
    isSubmitting: false,
    isEventCompletionChecksRequired: false,
    isCaseFlagSubmission: false,
    isLinkedCasesSubmission: false,
    callbackErrorsSubject: of(null),
    error: null,
    getCaseId: () => caseView.case_id,
    navigateToPage: () => Promise.resolve(true),
    submit: () => undefined,
    submitForm: () => undefined,
    onEventCanBeCompleted: () => undefined,
    cancelled: { emit: () => undefined }
  };

  const resultColumns = [
    { case_field_id: 'result-label', case_field_type: textType(), label: 'Result label', order: 1 },
    { case_field_id: 'result-value', case_field_type: textType(), label: 'Result value', order: 2 }
  ];
  const result = {
    case_id: '1234567890123456',
    case_fields: {
      ContextName: 'Context value',
      'result-label': 'Result label for ${ContextName}',
      'result-value': 'Result value for ${ContextName}'
    },
    supplementary_data: {}
  };
  const draftResult = {
    case_id: 'DRAFT1234567890123456',
    case_fields: {
      ContextName: 'Context value',
      'result-label': 'Draft label for ${ContextName}',
      'result-value': 'Draft value for ${ContextName}'
    },
    supplementary_data: {}
  };
  const searchResult = {
    columns: resultColumns,
    results: [result, draftResult],
    hasDrafts: () => true
  };

  return {
    contextFields,
    formFields: [formField],
    form,
    complex: createComplexField('component-complex', 'Component complex label for ${ContextName}', 'OPTIONAL'),
    label: createField('component-label', 'Label component for ${ContextName}', null, labelType()),
    caseHistory,
    caseView,
    caseEdit,
    jurisdiction,
    caseType,
    searchResult
  };
}
