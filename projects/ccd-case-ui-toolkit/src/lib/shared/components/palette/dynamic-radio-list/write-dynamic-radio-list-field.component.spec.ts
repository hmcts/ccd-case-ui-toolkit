import { DebugElement } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { CaseField } from '../../../domain/definition/case-field.model';
import { FieldType } from '../../../domain/definition/field-type.model';
import { attr } from '../../../test/helpers';
import { MockFieldLabelPipe } from '../../../test/mock-field-label.pipe';
import { MockRpxTranslatePipe } from '../../../test/mock-rpx-translate.pipe';
import { PaletteUtilsModule } from '../utils/utils.module';
import { WriteDynamicRadioListFieldComponent } from './write-dynamic-radio-list-field.component';

const VALUE = 'F';
const EXPECTED_LABEL = 'Female';
const FIELD_ID = 'MaritalStatus';
const FIELD_LIST_ITEMS = [
  {
    code: 'M',
    label: 'Male',
    order: 1
  },
  {
    code: VALUE,
    label: EXPECTED_LABEL,
    order: 2
  },
  {
    code: 'O',
    label: 'Other',
    order: 3
  }
];

const FIELD_TYPE: FieldType = {
  id: 'Gender',
  type: 'DynamicList',
};

const CASE_FIELD: CaseField = ({
  id: FIELD_ID,
  label: 'X',
  display_context: 'OPTIONAL',
  field_type: FIELD_TYPE,
  value: VALUE,
  list_items: FIELD_LIST_ITEMS
}) as CaseField;

const FORM_GROUP: FormGroup = new FormGroup({});

describe('WriteDynamicRadioListFieldComponent', () => {

  const $RADIO = By.css('.form-group input[type="radio"]');

  let fixture: ComponentFixture<WriteDynamicRadioListFieldComponent>;
  let component: WriteDynamicRadioListFieldComponent;
  let de: DebugElement;

  beforeEach(waitForAsync(() => {
    TestBed
      .configureTestingModule({
        imports: [
          ReactiveFormsModule,
          PaletteUtilsModule
        ],
        declarations: [
          WriteDynamicRadioListFieldComponent,
          MockRpxTranslatePipe,
          MockFieldLabelPipe
        ],
        providers: []
      })
      .compileComponents();

    fixture = TestBed.createComponent(WriteDynamicRadioListFieldComponent);
    component = fixture.componentInstance;

    component.caseField = CASE_FIELD;
    component.formGroup = FORM_GROUP;

    de = fixture.debugElement;
    fixture.detectChanges();
  }));

  it('should add a formControl linked to the field ID to the formGroup', () => {
    expect(FORM_GROUP.controls[FIELD_ID]).toBeTruthy();
  });

  it('should initialise formControl with provided value', () => {
    expect(FORM_GROUP.controls[FIELD_ID].value).toBe(VALUE);
  });

  it('should render all options', () => {
    const options = de.queryAll($RADIO);

    expect(options.length).toEqual(3);
    expect(attr(options[0], 'type')).toEqual('radio');
    expect(attr(options[0], 'id')).toEqual('MaritalStatus_M');
    expect(attr(options[1], 'id')).toEqual('MaritalStatus_F');
    expect(attr(options[2], 'id')).toEqual('MaritalStatus_O');
  });

  it('should label the radio group with a visible legend', () => {
    const legend = de.query(By.css('fieldset > legend')).nativeElement as HTMLElement;

    expect(legend.textContent.trim()).toBe('X (Optional)');
    expect(getComputedStyle(legend).display).not.toBe('none');
    expect(de.query(By.css('label[for="MaritalStatus"]'))).toBeNull();
  });

  it('should include the question before the hint in the group legend', () => {
    component.caseField = { ...CASE_FIELD, hint_text: 'Select the type of claimant you represent' } as CaseField;
    fixture.detectChanges();

    const legend = de.query(By.css('fieldset > legend')).nativeElement as HTMLElement;
    const question = legend.querySelector('.form-label');
    const hint = legend.querySelector('.form-hint');

    expect(hint).not.toBeNull();
    expect(hint.textContent).toBe(component.caseField.hint_text);
    expect(legend.textContent.trim().replace(/\s+/g, ' ')).toBe('X (Optional) Select the type of claimant you represent');
    expect(question.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    for (const radio of de.queryAll($RADIO)) {
      expect(attr(radio, 'aria-describedby')).toBeNull();
    }
  });

  it('should omit the hint when none is provided or it is removed', () => {
    expect(de.query(By.css('.form-hint'))).toBeNull();

    component.caseField = { ...CASE_FIELD, hint_text: 'Select the type of claimant you represent' } as CaseField;
    fixture.detectChanges();
    expect(de.query(By.css('legend .form-hint'))).not.toBeNull();

    component.caseField = { ...CASE_FIELD } as CaseField;
    fixture.detectChanges();
    expect(de.query(By.css('.form-hint'))).toBeNull();
  });

  it('should preserve the existing fallback when neither a label nor a hint is provided', () => {
    component.caseField = { ...CASE_FIELD, label: '', hint_text: undefined } as CaseField;
    fixture.detectChanges();

    expect(de.query(By.css('legend .form-label')).nativeElement.textContent.trim()).toBe('Select an option below');
  });

  it('should not add fallback text when only a hint is provided', () => {
    component.caseField = { ...CASE_FIELD, label: '', hint_text: 'Select the type of claimant you represent' } as CaseField;
    fixture.detectChanges();

    expect(de.query(By.css('legend .form-label'))).toBeNull();
    expect(de.query(By.css('legend')).nativeElement.textContent.trim()).toBe(component.caseField.hint_text);
  });

  // Note: Currently unknown why this is the default for a parent with relevant value
  it('test parent value sets element ID', () => {
    component.parent = {value: {id: '1', value: 'value'}} as any;
    fixture.detectChanges();
    const options = de.queryAll($RADIO);

    expect(options.length).toEqual(3);
    expect(attr(options[0], 'type')).toEqual('radio');
    expect(attr(options[0], 'id')).toEqual('1value');
    expect(attr(options[1], 'id')).toEqual('1value');
    expect(attr(options[2], 'id')).toEqual('1value');
  });

  it('test parent value not present', () => {
    component.parent = {value: null} as any;
    fixture.detectChanges();
    const options = de.queryAll($RADIO);

    expect(options.length).toEqual(3);
    expect(attr(options[0], 'type')).toEqual('radio');
    expect(attr(options[0], 'id')).toEqual('MaritalStatus_M');
    expect(attr(options[1], 'id')).toEqual('MaritalStatus_F');
    expect(attr(options[2], 'id')).toEqual('MaritalStatus_O');
  });
});
