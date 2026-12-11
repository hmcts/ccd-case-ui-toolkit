import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { PlaceholderService } from '../../directives/substitutor/services/placeholder.service';
import { CaseField } from '../../domain';
import { FieldsUtils } from '../../services/fields/fields.utils';
import { CcdInterpolatePipe } from './ccd-interpolate.pipe';

describe('CcdInterpolatePipe', () => {

  let pipe: CcdInterpolatePipe;
  const placeholderService: PlaceholderService = new PlaceholderService();
  const fieldsUtils: FieldsUtils = new FieldsUtils();

  const caseFields: CaseField[] = [
    ({
      id: 'FirstNameId',
      label: 'First name',
      value: 'John',
      display_context: 'OPTIONAL',
      field_type: {
        id: 'Text',
        type: 'Text'
      }
    }) as CaseField,
    ({
      id: 'LastNameId',
      label: 'Last name',
      value: 'West',
      display_context: 'OPTIONAL',
      field_type: {
        id: 'Text',
        type: 'Text'
      }
    }) as CaseField,
    ({
      id: 'Case_ReferenceId',
      label: 'Case_Reference',
      value: '123456',
      display_context: 'OPTIONAL',
      field_type: {
        id: 'Text',
        type: 'Text'
      }
    }) as CaseField,
  ];

  const formGroup = new FormGroup({
    data: new FormGroup({
      FirstNameId: new FormControl(),
      LastNameId: new FormControl(),
      Case_ReferenceId: new FormControl(),
      BirthDay: new FormControl()
    }),
    age: new FormControl()
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: PlaceholderService, useValue: placeholderService },
        { provide: FieldsUtils, useValue: fieldsUtils }
      ]});

    pipe = new CcdInterpolatePipe(placeholderService, fieldsUtils);
  });

  it('should substitue the placeholders in the value with matching values in the caseFields', () => {
    expect(pipe.transform('${Case_ReferenceId}: ${FirstNameId}', caseFields)).toBe('123456: John');
    expect(pipe.transform('${Case_ReferenceId}: ${LastNameId}', caseFields, formGroup.getRawValue())).toBe('123456: West');
  });

  it('should substitue the placeholders in the value with matching values in the caseFields and formGroup', () => {
    expect(pipe.transform('${Case_ReferenceId}: ${age}', caseFields, {age: 10})).toBe('123456: 10');

    formGroup.controls['age'].setValue(42);
    expect(pipe.transform('${Case_ReferenceId}: ${age}', caseFields, formGroup.getRawValue())).toBe('123456: 42');

    formGroup.controls['data'].controls['BirthDay'].setValue('01/01/2000');
    expect(pipe.transform('${Case_ReferenceId}: ${data.BirthDay}', caseFields, formGroup.getRawValue())).toBe('123456: 01/01/2000');
  });

  it('does not substitue the placeholders in the value when no matching keys exist', () => {
    expect(pipe.transform('No matching ${some-placeholder}', caseFields, {age: 10})).toBe('No matching ${some-placeholder}');
    expect(pipe.transform('No matching ${some-placeholder}', caseFields)).toBe('No matching ${some-placeholder}');
    expect(pipe.transform('No matching ${some-placeholder}', [])).toBe('No matching ${some-placeholder}');
  });
});
