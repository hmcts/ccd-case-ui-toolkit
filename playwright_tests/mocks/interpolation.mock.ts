import { CaseField, FieldType } from '../../projects/ccd-case-ui-toolkit/src';
import { FieldsUtils } from '../../projects/ccd-case-ui-toolkit/src/lib/shared/services/fields/fields.utils';

const textFieldType = (): FieldType => Object.assign(new FieldType(), {
  id: 'Text',
  type: 'Text'
});

const labelFieldType = (): FieldType => Object.assign(new FieldType(), {
  id: 'Label',
  type: 'Label'
});

const complexFieldType = (fields: CaseField[]): FieldType => Object.assign(new FieldType(), {
  id: 'Complex',
  type: 'Complex',
  complex_fields: fields
});

const collectionFieldType = (collectionFieldTypeValue: FieldType): FieldType => Object.assign(new FieldType(), {
  id: 'Collection',
  type: 'Collection',
  collection_field_type: collectionFieldTypeValue
});

const field = (
  id: string,
  label: string,
  value: any,
  fieldType: FieldType,
  hintText: string | null = null,
  displayContext = 'OPTIONAL'
): CaseField => {
  const result = Object.assign(new CaseField(), {
    id,
    label,
    hint_text: hintText,
    display_context: displayContext,
    field_type: fieldType,
    metadata: false
  });
  result.value = value;
  return result;
};

export type InterpolationFixture = {
  contextFields: CaseField[];
  cloneContextFieldsA: CaseField[];
  cloneContextFieldsB: CaseField[];
  fields: {
    label: CaseField;
    write: CaseField;
    read: CaseField;
    deep: CaseField;
    collection: CaseField;
    cloneA: CaseField;
    cloneB: CaseField;
    disabled: CaseField;
    noCache: CaseField;
    missing: CaseField;
  };
};

export function buildInterpolationFixture(): InterpolationFixture {
  const contextName = field('ContextName', 'Context name', 'Context value', textFieldType(), null, 'READONLY');
  const formName = field('FormName', 'Form name', 'Context form value', textFieldType(), null, 'READONLY');
  const disabledName = field('DisabledName', 'Disabled name', 'Context disabled value', textFieldType(), null, 'READONLY');
  const collectionItemName = field('ItemName', 'Item name', null, textFieldType());
  const collection = field(
    'Items',
    'Items',
    [
      { id: 'item-1', value: 'First item' },
      { id: 'item-2', value: 'Second item' }
    ],
    collectionFieldType(textFieldType()),
    null,
    'READONLY'
  );

  const postcode = field('Postcode', 'Postcode', 'SW1A 1AA', textFieldType());
  const address = field('Address', 'Address', { Postcode: 'SW1A 1AA' }, complexFieldType([postcode]), null, 'READONLY');
  const person = field('Person', 'Person', { Address: { Postcode: 'SW1A 1AA' } }, complexFieldType([address]), null, 'READONLY');
  const cloneTemplate = field(
    'interpolation-clone-template',
    'Clone ${CloneValue}',
    'Clone value ${CloneValue}',
    textFieldType(),
    'Clone hint ${CloneValue}'
  );
  const fieldsUtils = new FieldsUtils();
  const cloneA = fieldsUtils.cloneCaseField(cloneTemplate);
  cloneA.id = 'interpolation-clone-a';
  const cloneB = fieldsUtils.cloneCaseField(cloneTemplate);
  cloneB.id = 'interpolation-clone-b';
  const cloneContextField = (value: string): CaseField => field(
    'CloneValue',
    'Clone value',
    value,
    textFieldType(),
    null,
    'READONLY'
  );

  return {
    contextFields: [contextName, formName, disabledName, collection, collectionItemName, person],
    cloneContextFieldsA: [cloneContextField('First clone value')],
    cloneContextFieldsB: [cloneContextField('Second clone value')],
    fields: {
      label: field('interpolation-label', 'Label for ${ContextName}', null, labelFieldType()),
      write: field(
        'interpolation-write',
        'Write label for ${FormName}',
        null,
        textFieldType(),
        'Write hint for ${FormName}'
      ),
      read: field(
        'interpolation-read',
        'Read label for ${ContextName}',
        'Read value for ${ContextName}',
        textFieldType(),
        'Read hint for ${ContextName}',
        'READONLY'
      ),
      deep: field(
        'interpolation-deep',
        'Deep label for ${data.Person.Address.Postcode}',
        'Deep value for ${data.Person.Address.Postcode}',
        textFieldType(),
        'Deep hint for ${data.Person.Address.Postcode}',
        'READONLY'
      ),
      collection: field(
        'interpolation-collection',
        'Collection label ${Items}',
        'Collection value ${Items}',
        textFieldType(),
        'Collection hint ${Items}',
        'READONLY'
      ),
      cloneA,
      cloneB,
      disabled: field(
        'interpolation-disabled',
        'Disabled label ${DisabledName}',
        'Disabled value ${DisabledName}',
        textFieldType(),
        'Disabled hint ${DisabledName}',
        'READONLY'
      ),
      noCache: field('interpolation-no-cache', 'No cache ${[NOCACHE]ContextName}', null, labelFieldType()),
      missing: field('interpolation-missing', 'Missing ${MissingValue}', 'Missing ${MissingValue}', textFieldType())
    }
  };
}
