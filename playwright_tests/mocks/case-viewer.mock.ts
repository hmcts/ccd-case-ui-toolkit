import { CaseField, CaseView } from '../../projects/ccd-case-ui-toolkit/src/public-api';

const textField = (id: string, label: string, value?: string): CaseField => Object.assign(new CaseField(), {
  id,
  label,
  field_type: { id: 'Text', type: 'Text' },
  display_context: 'READONLY',
  value
});

const caseMatches = Object.assign(new CaseField(), {
  id: 'caseMatches',
  label: '',
  display_context: 'READONLY',
  field_type: {
    id: 'Collection',
    type: 'Collection',
    collection_field_type: {
      id: 'CaseMatch',
      type: 'Complex',
      complex_fields: [
        textField('type', 'Type'),
        textField('fullName', 'Full name'),
        textField('dob', 'Date of birth'),
        textField('dod', 'Date of death'),
        textField('postcode', 'Postcode')
      ]
    }
  },
  value: ['Alex Example', 'Sam Example'].map((fullName, index) => ({
    id: String(index + 1),
    value: {
      type: 'Grant of Representation',
      fullName,
      dob: '1942-01-03',
      dod: '2025-01-03',
      postcode: 'SW1A 1AA'
    }
  }))
});

export const probateCase: CaseView = {
  case_id: '1111222233334444',
  case_type: {
    id: 'GrantOfRepresentation',
    name: 'Grant of Representation',
    jurisdiction: { id: 'PROBATE', name: 'Probate' }
  },
  state: { id: 'CasePrinted', name: 'Case printed' },
  channels: [],
  events: [],
  triggers: [{
    id: 'handleSupplementaryEvidence',
    name: 'Handle supplementary evidence',
    description: 'Handle supplementary evidence'
  }],
  metadataFields: [],
  tabs: [
    { id: 'applicantDetailsTab', label: 'Applicant details', order: 1, fields: [textField('applicantName', 'Name', 'Jo Example')] },
    { id: 'caseMatchesTab', label: 'Case matches', order: 2, fields: [caseMatches] }
  ]
};
