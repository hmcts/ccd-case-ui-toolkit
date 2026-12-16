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

const hearings = Object.assign(new CaseField(), {
  id: 'hearings',
  label: '',
  display_context: 'READONLY',
  display_context_parameter: '#TABLE(number, date, type, venue)',
  field_type: {
    id: 'Collection',
    type: 'Collection',
    collection_field_type: {
      id: 'Hearing',
      type: 'Complex',
      complex_fields: [
        textField('number', 'Hearing Number'),
        textField('date', 'Hearing Dates'),
        textField('type', 'Hearing type'),
        textField('venue', 'Hearing Venue'),
        textField('format', 'Hearing Format')
      ]
    }
  },
  value: [{ id: '1', value: { number: '1', date: '7 Jan 2027', type: 'Costs Hearing', venue: 'Newcastle CFT', format: 'Hybrid' } }]
});

const divider = Object.assign(new CaseField(), {
  id: 'hearingsDivider',
  label: '---',
  display_context: 'READONLY',
  field_type: { id: 'Label', type: 'Label' }
});

const claimantDetails = Object.assign(new CaseField(), {
  id: 'claimantDetails',
  label: 'Claimant Details',
  display_context: 'READONLY',
  field_type: {
    id: 'ClaimantDetails',
    type: 'Complex',
    complex_fields: [textField('firstName', 'First name'), textField('lastName', 'Last name')]
  },
  value: { firstName: 'Alex', lastName: 'Example' }
});

const claimantDocuments = Object.assign(new CaseField(), {
  id: 'claimantDocuments',
  label: 'Claimant Documents',
  display_context: 'READONLY',
  display_context_parameter: '#TABLE(document, type)',
  field_type: {
    id: 'Collection',
    type: 'Collection',
    collection_field_type: {
      id: 'ClaimantDocument',
      type: 'Complex',
      complex_fields: [textField('document', 'Document'), textField('type', 'Type of Document')]
    }
  },
  value: [{ id: '1', value: { document: 'Example claim.pdf', type: 'ET1' } }]
});

const claimantAddress = Object.assign(new CaseField(), {
  id: 'claimantAddress',
  label: 'Address',
  display_context: 'READONLY',
  field_type: {
    id: 'AddressUK',
    type: 'Complex',
    complex_fields: [textField('AddressLine1', 'Building and Street'), textField('PostTown', 'Town or City')]
  },
  value: { AddressLine1: '1 Example Street', PostTown: 'Leeds' }
});

export const employmentCase: CaseView = {
  ...probateCase,
  case_type: {
    id: 'ET_EnglandWales',
    name: 'Employment Tribunal',
    jurisdiction: { id: 'EMPLOYMENT', name: 'Employment' }
  },
  tabs: [
    { id: 'caseDetails', label: 'Case Details', order: 1, fields: [textField('caseName', 'Case name', 'Example case')] },
    { id: 'ecmHearings', label: 'ECM Hearings', order: 2, fields: [hearings, divider] },
    { id: 'claimant', label: 'Claimant', order: 3, fields: [claimantDetails, claimantDocuments, claimantAddress] }
  ]
};
