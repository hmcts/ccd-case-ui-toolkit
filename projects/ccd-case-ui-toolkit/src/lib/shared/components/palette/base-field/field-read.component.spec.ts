import { Component, DebugElement, Input } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { plainToClassFromExist } from 'class-transformer';
import { of } from 'rxjs';
import { CaseEditDataService } from '../../../commons/case-edit-data';
import { CaseEventData } from '../../../domain/case-event-data.model';
import { CaseField } from '../../../domain/definition';
import { Draft } from '../../../domain/draft.model';
import { CaseFieldService } from '../../../services/case-fields/case-field.service';
import { FieldTypeSanitiser } from '../../../services/form/field-type-sanitiser';
import { FormErrorService } from '../../../services/form/form-error.service';
import { FormValueService } from '../../../services/form/form-value.service';
import { MockRpxTranslatePipe } from '../../../test/mock-rpx-translate.pipe';
import { WizardPage } from '../../case-editor/domain/wizard-page.model';
import { Wizard } from '../../case-editor/domain/wizard.model';
import { PageValidationService } from '../../case-editor/services/page-validation.service';
import { PaletteService } from '../palette.service';
import { FieldReadComponent } from './field-read.component';
import { PaletteContext } from './palette-context.enum';

import createSpyObj = jasmine.createSpyObj;

const $FIELD_READ_LABEL = By.css('ccd-field-read-label');
const $FIELD_TEST = By.css('ccd-field-read-label span.text-cls');

const CASE_FIELD: CaseField = plainToClassFromExist(new CaseField(), {
  _list_items: [],
  id: 'PersonFirstName',
  label: 'First name',
  field_type: {
    id: 'Text',
    type: 'Text'
  },
  _value: 'Johnny',
  display_context: 'READONLY'
});

const CLASS = 'text-cls';

@Component({
  template: `
    <span class="${CLASS}">{{ caseField?.label }}</span>
  `,
  standalone: false
})
class FieldTestComponent {
  @Input() public caseField: CaseField;
}

@Component({
  selector: 'ccd-field-read-label',
  template: `
    <ng-content></ng-content>
  `,
  standalone: false
})
class FieldReadLabelComponent {
  @Input()
  public caseField: CaseField;

  @Input()
  public withLabel: boolean;

  @Input()
  public topLevelFormGroup: FormGroup;

}

describe('FieldReadComponent', () => {
  let fixture: ComponentFixture<FieldReadComponent>;
  let component: FieldReadComponent;
  let de: DebugElement;

  let paletteService: any;

  const formGroup: FormGroup = new FormGroup({});
  const caseFields: CaseField[] = [CASE_FIELD];
  let caseEditComponentStub: any;
  const FORM_GROUP = new FormGroup({
    data: new FormGroup({ field1: new FormControl('SOME_VALUE') })
  });
  const wizardPage = createWizardPage([createCaseField('field1', 'field1Value')], false, 0);
  const WIZARD = new Wizard([wizardPage]);
  const caseField1 = new CaseField();
  const firstPage = new WizardPage();
  let cancelled: any;
  const someObservable = {
    subscribe: () => new Draft()
  };
  const caseField2 = new CaseField();
  let route: any;
  const fieldTypeSanitiser = new FieldTypeSanitiser();
  const formValueService = new FormValueService(fieldTypeSanitiser);
  const formErrorService = new FormErrorService();
  const caseFieldService = new CaseFieldService();
  const caseEditDataService = new CaseEditDataService();
  const pageValidationService = new PageValidationService(caseFieldService);
  const dialog: any = '';

  beforeEach(waitForAsync(() => {
    paletteService = createSpyObj<PaletteService>('paletteService', [
      'getFieldComponentClass'
    ]);
    paletteService.getFieldComponentClass.and.returnValue(FieldTestComponent);

    cancelled = createSpyObj('cancelled', ['emit']);
    caseEditComponentStub = {
      form: FORM_GROUP,
      wizard: WIZARD,
      data: '',
      eventTrigger: { case_fields: [caseField1], name: 'Test event trigger name', can_save_draft: true },
      hasPrevious: () => true,
      getPage: () => firstPage,
      first: () => true,
      next: () => true,
      previous: () => true,
      cancel: () => undefined,
      cancelled,
      validate: (caseEventData: CaseEventData) => of(caseEventData),
      saveDraft: (_: CaseEventData) => of(someObservable),
      caseDetails: { case_id: '1234567812345678', tabs: [], metadataFields: [caseField2] },
    };
    route = {
      params: of({ id: 123 }),
      snapshot: {
        queryParamMap: createSpyObj('queryParamMap', ['get'])
      }
    };

    TestBed
      .configureTestingModule({
        imports: [
          ReactiveFormsModule,
          FormsModule
        ],
        declarations: [
          FieldReadComponent,
          FieldTestComponent,
          FieldReadLabelComponent,
          // Mocks
          MockRpxTranslatePipe
        ],
        providers: [
          { provide: PaletteService, useValue: paletteService },
        ]
      })
      .compileComponents();

    fixture = TestBed.createComponent(FieldReadComponent);
    component = fixture.componentInstance;

    component.caseField = CASE_FIELD;
    component.caseFields = caseFields;
    component.formGroup = formGroup;
    component.context = PaletteContext.CHECK_YOUR_ANSWER;

    de = fixture.debugElement;
    fixture.detectChanges();
  }));

  it('should get field read class from PaletteService', () => {
    expect(paletteService.getFieldComponentClass).toHaveBeenCalledWith(CASE_FIELD, false);
  });

  it('should inject component instance as child', () => {
    fixture.detectChanges();

    const fieldReadLabelComponent = de.query($FIELD_READ_LABEL);
    expect(fieldReadLabelComponent.children.length).toBe(1);

    const fieldReadLabel = fieldReadLabelComponent.componentInstance;
    expect(fieldReadLabel.caseField).toBe(CASE_FIELD);

    const fieldTestComponent = de.query($FIELD_TEST);
    expect(fieldTestComponent).toBeTruthy();

    const fieldTest = fieldTestComponent.componentInstance;
    expect(fieldTest.caseField).toEqual(CASE_FIELD);
    expect(fieldTest.caseFields).toBe(caseFields);
    expect(fieldTest.formGroup).toBe(formGroup);
  });

  it('should pass context to field instance', () => {
    fixture.detectChanges();

    const fieldTest = de.query($FIELD_TEST).componentInstance;
    expect(fieldTest.context).toBe(PaletteContext.CHECK_YOUR_ANSWER);
  });

  it('should NOT display label by default', () => {
    fixture.detectChanges();

    const fieldReadLabelComponent = de.query(By.css('ccd-field-read-label'));
    const fieldReadLabel = fieldReadLabelComponent.componentInstance;
    expect(fieldReadLabel.withLabel).toBe(false);
  });

  it('should display label if required', () => {
    component.withLabel = true;
    fixture.detectChanges();

    const fieldReadLabelComponent = de.query(By.css('ccd-field-read-label'));
    const fieldReadLabel = fieldReadLabelComponent.componentInstance;
    expect(fieldReadLabel.withLabel).toBe(true);
  });

  it('should forward a replacement field and refresh the existing dynamic renderer', () => {
    fixture.detectChanges();
    const originalRenderer = de.query($FIELD_TEST).componentInstance;
    const updatedField = Object.assign(new CaseField(), CASE_FIELD, {
      label: 'Welsh PRIVATE_NAME', labelRequiresInterpolation: true, isTranslated: true
    });

    fixture.componentRef.setInput('caseField', updatedField);
    fixture.detectChanges();

    const rendered = de.query($FIELD_TEST);
    expect(rendered.componentInstance).toBe(originalRenderer);
    expect(rendered.componentInstance.caseField).toBe(updatedField);
    expect(rendered.nativeElement.textContent).toBe('Welsh PRIVATE_NAME');
    expect(paletteService.getFieldComponentClass).toHaveBeenCalledTimes(1);
  });

  [
    { input: 'caseFields', value: [new CaseField()] },
    { input: 'formGroup', value: new FormGroup({}) },
    { input: 'topLevelFormGroup', value: new FormGroup({}) },
    { input: 'parent', value: new FormGroup({}) },
    { input: 'idPrefix', value: 'updated_' },
    { input: 'caseReference', value: '1234567812345678' },
    { input: 'context', value: PaletteContext.TABLE_VIEW }
  ].forEach(({ input, value }) => {
    it(`should forward a changed ${input} to the existing renderer`, () => {
      fixture.detectChanges();
      const originalRenderer = de.query($FIELD_TEST).componentInstance;

      fixture.componentRef.setInput(input, value);
      fixture.detectChanges();

      expect(de.query($FIELD_TEST).componentInstance).toBe(originalRenderer);
      expect(originalRenderer[input]).toBe(value);
      expect(paletteService.getFieldComponentClass).toHaveBeenCalledTimes(1);
    });
  });

  ['FixedList', 'DynamicList', 'DynamicMultiSelectList'].forEach(type => {
    it(`should retain CaseField conversion when a replacement ${type} field arrives`, () => {
      const updatedField = {
        id: 'List', label: 'List label', field_type: { id: type, type }, value: null
      };
      fixture.componentRef.setInput('caseField', updatedField);
      fixture.detectChanges();

      const renderedField = de.query($FIELD_TEST).componentInstance.caseField;
      expect(renderedField instanceof CaseField).toBe(true);
      expect(renderedField).toBe(component.caseField);
      expect(renderedField.label).toBe('List label');
    });
  });

  it('should recalculate labelCanBeTranslated for a replacement label field', () => {
    const updatedField = Object.assign(new CaseField(), {
      id: 'Label', label: 'Label content', field_type: { id: 'Label', type: 'Label' }
    });
    fixture.componentRef.setInput('caseField', updatedField);
    fixture.detectChanges();
    expect(de.query($FIELD_TEST).componentInstance.labelCanBeTranslated).toBe(true);

    fixture.componentRef.setInput('caseField', CASE_FIELD);
    fixture.detectChanges();
    expect(de.query($FIELD_TEST).componentInstance.labelCanBeTranslated).toBe(false);
  });

  it('should use the latest inputs if they change before deferred creation completes', async () => {
    const pendingFixture = TestBed.createComponent(FieldReadComponent);
    pendingFixture.componentRef.setInput('caseField', CASE_FIELD);
    pendingFixture.detectChanges();
    const updatedField = Object.assign(new CaseField(), CASE_FIELD, { label: 'Latest label' });
    pendingFixture.componentRef.setInput('caseField', updatedField);
    pendingFixture.detectChanges();
    await pendingFixture.whenStable();
    pendingFixture.detectChanges();

    expect(pendingFixture.debugElement.query($FIELD_TEST).componentInstance.caseField).toBe(updatedField);
    pendingFixture.destroy();
  });

  it('should not create a dynamic child after its view is destroyed', async () => {
    const callsBefore = paletteService.getFieldComponentClass.calls.count();
    const pendingFixture = TestBed.createComponent(FieldReadComponent);
    pendingFixture.componentRef.setInput('caseField', CASE_FIELD);
    pendingFixture.detectChanges();
    pendingFixture.destroy();
    await Promise.resolve();

    expect(paletteService.getFieldComponentClass.calls.count()).toBe(callsBefore);
  });

  function createCaseField(id: string, value: any, displayContext = 'READONLY'): CaseField {
    const cf = new CaseField();
    cf.id = id;
    cf.value = value;
    cf.display_context = displayContext;
    return cf;
  }

  function createWizardPage(fields: CaseField[], isMultiColumn = false, order = 0): WizardPage {
    const wp: WizardPage = new WizardPage();
    wp.case_fields = fields;
    wp.label = 'Test Label';
    wp.getCol1Fields = () => fields;
    wp.getCol2Fields = () => fields;
    wp.isMultiColumn = () => isMultiColumn;
    wp.order = order;
    return wp;
  }
});
