import { DebugElement } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RpxTranslationService } from 'rpx-xui-translation';
import { of } from 'rxjs';
import { FormModule } from '../../../../components/form/form.module';
import { CaseField, FieldType } from '../../../domain';
import { CaseFieldService } from '../../../services';
import { MockRpxTranslatePipe } from '../../../test/mock-rpx-translate.pipe';
import { PaletteUtilsModule } from '../utils';
import { WriteDateFieldComponent } from './write-date-field.component';

const FIELD_ID = 'CreatedAt';
const FIELD_TYPE: FieldType = {
  id: 'Date',
  type: 'Date'
};
const VALUE = '2017-07-26';
const aRealCaseField = new CaseField();

const caseFieldData: CaseField = ({
  id: FIELD_ID,
  label: 'X',
  display_context: 'OPTIONAL',
  field_type: FIELD_TYPE,
  value: VALUE
}) as CaseField;
// We need a read case field so that it has the correct methods available
Object.keys(caseFieldData).forEach(key => { aRealCaseField[key] = caseFieldData[key]; });
const CASE_FIELD: CaseField = aRealCaseField;

const FORM_GROUP: FormGroup = new FormGroup({});

describe('WriteDateFieldComponent', () => {

  let fixture: ComponentFixture<WriteDateFieldComponent>;
  let component: WriteDateFieldComponent;
  let de: DebugElement;
  const caseFieldService = new CaseFieldService();

  beforeEach(waitForAsync(() => {
    TestBed
      .configureTestingModule({
        imports: [
          ReactiveFormsModule,
          PaletteUtilsModule,
          FormModule,
        ],
        declarations: [
          WriteDateFieldComponent,
          MockRpxTranslatePipe
        ],
        providers: [
          { provide: CaseFieldService, useValue: caseFieldService },
          {
            provide: RpxTranslationService, useValue: jasmine.createSpyObj('RpxTranslationService',
              ['getTranslation$', 'getTranslationWithReplacements$', 'translate'])
          },
        ]
      })
      .compileComponents();

    fixture = TestBed.createComponent(WriteDateFieldComponent);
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

  it('should not describe the date inputs while the field is valid', () => {
    const inputs: HTMLInputElement[] = Array.from(de.nativeElement.querySelectorAll('input'));
    expect(inputs.length).toBe(3);
    inputs.forEach(input => expect(input.hasAttribute('aria-describedby')).toBeFalse());
  });

  it('should point every date input at the visible error message when the field is invalid', () => {
    const translationService = TestBed.inject(RpxTranslationService) as jasmine.SpyObj<RpxTranslationService>;
    translationService.getTranslation$.and.returnValue(of('X'));
    translationService.getTranslationWithReplacements$.and.returnValue(of('X is required'));
    component.dateControl.setErrors({ required: true });
    component.dateControl.markAsTouched();
    fixture.detectChanges();

    const error: HTMLElement = de.nativeElement.querySelector('.govuk-error-message');
    expect(error.id).toBe(`${FIELD_ID}-error`);
    const inputs: HTMLInputElement[] = Array.from(de.nativeElement.querySelectorAll('input'));
    inputs.forEach(input => expect(input.getAttribute('aria-describedby')).toBe(`${FIELD_ID}-error`));
  });
});
