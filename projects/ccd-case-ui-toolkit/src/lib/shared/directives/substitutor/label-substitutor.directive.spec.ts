import { ChangeDetectorRef, Component, DebugElement, Input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { CaseField } from '../../domain/definition/case-field.model';
import { FormatTranslatorService } from '../../services/case-fields/format-translator.service';
import { FieldsUtils } from '../../services/fields/fields.utils';
import { LabelFieldComponent } from '../../components/palette/label/label-field.component';
import { FieldReadComponent } from '../../components/palette/base-field/field-read.component';
import { FieldReadLabelComponent } from '../../components/palette/base-field/field-read-label.component';
import { PaletteService } from '../../components/palette/palette.service';
import { LabelSubstitutorDirective } from './label-substitutor.directive';
import { PlaceholderService } from './services/placeholder.service';
import createSpyObj = jasmine.createSpyObj;
import { RpxTranslatePipe, RpxTranslationConfig, RpxTranslationService } from 'rpx-xui-translation';
import { HttpClient, HttpHandler } from '@angular/common/http';
import { BehaviorSubject, Subject } from 'rxjs';

class MockRpxTranslationService {
  private langSubject = new BehaviorSubject<string>('en');
  private _language = 'en';
  translationResult = new BehaviorSubject<string>('');
  language$ = this.langSubject.asObservable();

  getTranslation$ = jasmine.createSpy('getTranslation$')
    .and.callFake(() => this.translationResult.asObservable());

  get language() {
    return this._language;
  }

  set language(lang: string) {
    this._language = lang;
    this.langSubject.next(lang);
  }

  setLanguage(lang: string) {
    this._language = lang;
    this.langSubject.next(lang);
  }
}

@Component({
  template: `
    <tr ccdLabelSubstitutor [caseField]="caseField" [formGroup]="formGroup" [contextFields]="caseFields"
        [elementsToSubstitute]="elementsToSubstitute">
      <td>{{caseField.label}}</td>
      <td>{{caseField.hint_text}}</td>
      <td>{{caseField.value}}</td>
    </tr>`,
  standalone: false
})
class TestHostComponent {

  @Input() public caseField: CaseField;
  @Input() public caseFields: CaseField[];
  @Input() public formGroup: FormGroup = new FormGroup({});
  @Input() public elementsToSubstitute: string[] = ['label', 'hint_text', 'value'];
}

@Component({
  templateUrl: '../../components/palette/label/label-field.html',
  standalone: false
})
class LabelTemplateTestHostComponent {
  public caseField: CaseField;
  public caseFields: CaseField[];
  public labelCanBeTranslated = true;
}

@Component({
  template: `
    <div ccdLabelSubstitutor [caseField]="caseField" [formGroup]="formGroup" [contextFields]="caseFields">
      <ccd-label-field *ngIf="showLabel && !useDynamicRenderer"
        [caseField]="caseField" [caseFields]="caseFields" [labelCanBeTranslated]="true">
      </ccd-label-field>
      <ccd-field-read *ngIf="showLabel && useDynamicRenderer"
        [caseField]="caseField" [caseFields]="caseFields" [formGroup]="formGroup">
      </ccd-field-read>
    </div>`,
  standalone: false
})
class NestedLabelTestHostComponent {
  public caseField: CaseField;
  public caseFields: CaseField[];
  public formGroup = new FormGroup({ personName: new FormControl('CURRENT_NAME') });
  public showLabel = true;
  public useDynamicRenderer = false;
}

@Component({
  template: `
    <div ccdLabelSubstitutor [caseField]="outerField" [formGroup]="outerForm"
      [elementsToSubstitute]="outerElements">
      <section ccdLabelSubstitutor [caseField]="middleField" [formGroup]="middleForm"
        [elementsToSubstitute]="middleElements">
        <span *ngIf="showInner" ccdLabelSubstitutor [caseField]="innerField" [formGroup]="innerForm"
          [elementsToSubstitute]="innerElements">{{ innerField.label }}</span>
      </section>
    </div>`,
  standalone: false
})
class OwnershipTestHostComponent {
  public outerField: CaseField;
  public middleField: CaseField;
  public innerField: CaseField;
  public outerElements = ['label', 'hint_text'];
  public middleElements: string[] = [];
  public innerElements = ['label', 'hint_text'];
  public outerForm = new FormGroup({ personName: new FormControl('OUTER_NAME') });
  public middleForm = new FormGroup({ personName: new FormControl('MIDDLE_NAME') });
  public innerForm = new FormGroup({ personName: new FormControl('INNER_NAME') });
  public showInner = true;
}

@Component({
  selector: 'ccd-markdown',
  template: '{{ content }}',
  standalone: false
})
class TestMarkdownComponent {
  @Input() public content: string;
}

const field = (id, value, fieldType, label?, hintText?) => {
  const caseField = new CaseField();
  caseField.id = id;
  caseField.value = value;
  caseField.field_type = fieldType;
  caseField.label = label;
  caseField.hint_text = hintText;
  return caseField;
};

const textField = (id, value, label?, hintText?) => {
  const caseField = new CaseField();
  caseField.id = id;
  caseField.value = value;
  caseField.field_type = {
    id,
    type: 'Text'
  };
  caseField.label = label;
  caseField.hint_text = hintText;
  return caseField;
};

describe('LabelSubstitutorDirective with the label-field template', () => {
  it('should never request translation of interpolated content while waiting or displaying a fallback', () => {
    const englishTemplate = 'Claim fee is ${feeAmount}';
    const welshTemplate = 'Ffi hawlio yw ${feeAmount}';
    const translationService = new MockRpxTranslationService();
    const placeholderService = createSpyObj<PlaceholderService>('placeholderService', ['resolvePlaceholders', 'hasPlaceholders']);
    placeholderService.hasPlaceholders.and.callFake(text => new PlaceholderService().hasPlaceholders(text));
    const mockTranslationPipe = createSpyObj<RpxTranslatePipe>('RpxTranslatePipe', ['transform']);
    placeholderService.resolvePlaceholders.and.callFake((_fields: object, text: string) =>
      text?.replace('${feeAmount}', '415')
    );
    TestBed.configureTestingModule({
      declarations: [LabelTemplateTestHostComponent, LabelSubstitutorDirective, TestMarkdownComponent, RpxTranslatePipe],
      providers: [
        FieldsUtils,
        FormatTranslatorService,
        { provide: PlaceholderService, useValue: placeholderService },
        { provide: RpxTranslatePipe, useValue: mockTranslationPipe },
        { provide: RpxTranslationService, useValue: translationService }
      ]
    });
    const fixture = TestBed.createComponent(LabelTemplateTestHostComponent);
    const comp = fixture.componentInstance;
    comp.caseField = field('FeeLabel', null, { id: 'Label', type: 'Label' }, englishTemplate);
    comp.caseFields = [comp.caseField, textField('feeAmount', '415')];
    translationService.translationResult.next(englishTemplate);
    fixture.detectChanges();
    expect(translationService.getTranslation$).not.toHaveBeenCalled();

    translationService.setLanguage('cy');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Claim fee is 415');

    translationService.translationResult.next(englishTemplate + ' [Translation in progress]');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Claim fee is 415');
    expect(fixture.nativeElement.textContent).not.toContain('[Translation in progress]');

    translationService.translationResult.next(englishTemplate);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Claim fee is 415');
    expect(comp.caseField.isTranslated).toBe(false);
    expect(comp.caseField.labelRequiresInterpolation).toBe(true);

    translationService.translationResult.next(welshTemplate);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Ffi hawlio yw 415');
    // The real template pipe would also call the service if it received the resolved label.
    expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(englishTemplate);
    expect(mockTranslationPipe.transform).not.toHaveBeenCalled();
    fixture.destroy();
  });
});

describe('LabelSubstitutorDirective with a nested label component', () => {
  const englishTemplate = 'Contact ${personName}';
  const welshTemplate = 'Cysylltwch a ${personName}';
  let translationService: MockRpxTranslationService;
  let translationResult: Subject<string>;
  let fixture: ComponentFixture<NestedLabelTestHostComponent>;
  let comp: NestedLabelTestHostComponent;
  let resolveSpy: jasmine.Spy;
  const displayedLabel = () => fixture.debugElement.query(By.css('ccd-markdown')).nativeElement.textContent.trim();

  beforeEach(() => {
    translationService = new MockRpxTranslationService();
    translationResult = new Subject<string>();
    translationService.getTranslation$.and.returnValue(translationResult.asObservable());
    TestBed.configureTestingModule({
      declarations: [
        NestedLabelTestHostComponent,
        LabelFieldComponent,
        FieldReadComponent,
        FieldReadLabelComponent,
        LabelSubstitutorDirective,
        TestMarkdownComponent,
        RpxTranslatePipe
      ],
      providers: [
        FieldsUtils,
        FormatTranslatorService,
        PlaceholderService,
        { provide: PaletteService, useValue: { getFieldComponentClass: () => LabelFieldComponent } },
        { provide: RpxTranslationService, useValue: translationService }
      ]
    });
    resolveSpy = spyOn(TestBed.inject(PlaceholderService), 'resolvePlaceholders').and.callThrough();
    fixture = TestBed.createComponent(NestedLabelTestHostComponent);
    comp = fixture.componentInstance;
    comp.caseField = field('ContactLabel', null, { id: 'Label', type: 'Label' }, englishTemplate);
    comp.caseFields = [comp.caseField];
  });

  [undefined, 'STALE_NAME'].forEach(caseValue => {
    it(`should preserve live form values when delayed Welsh arrives and the case value is ${caseValue}`, () => {
      if (caseValue !== undefined) {
        comp.caseFields.push(textField('personName', caseValue));
      }

      fixture.detectChanges();
      expect(displayedLabel()).toBe('Contact CURRENT_NAME');

      translationService.setLanguage('cy');
      fixture.detectChanges();
      translationResult.next(welshTemplate);
      fixture.detectChanges();

      // The form-aware outer directive can resolve the right value; it must not be overwritten by the inner one.
      expect(resolveSpy).toHaveBeenCalledWith(jasmine.objectContaining({ personName: 'CURRENT_NAME' }), welshTemplate);
      expect(displayedLabel()).toBe('Cysylltwch a CURRENT_NAME');
      expect(comp.caseField.label).toBe('Cysylltwch a CURRENT_NAME');
      expect(comp.caseField.labelRequiresInterpolation).toBe(true);
      expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(englishTemplate);
      fixture.destroy();
    });
  });

  it('should keep the form-aware result when Welsh is cached before initialisation', () => {
    translationService.setLanguage('cy');
    translationService.getTranslation$.and.returnValue(new BehaviorSubject(welshTemplate).asObservable());
    fixture.detectChanges();

    expect(displayedLabel()).toBe('Cysylltwch a CURRENT_NAME');
    expect(comp.caseField.isTranslated).toBe(true);
    expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(englishTemplate);
  });

  it('should preserve the owner across repeated language switches and use updated form values', () => {
    fixture.detectChanges();
    translationService.setLanguage('cy');
    translationResult.next(welshTemplate);
    fixture.detectChanges();
    expect(displayedLabel()).toBe('Cysylltwch a CURRENT_NAME');

    comp.formGroup.controls.personName.setValue('UPDATED_NAME');
    translationService.setLanguage('en');
    fixture.detectChanges();
    expect(displayedLabel()).toBe('Contact UPDATED_NAME');

    translationService.setLanguage('cy');
    translationResult.next(welshTemplate);
    fixture.detectChanges();
    expect(displayedLabel()).toBe('Cysylltwch a UPDATED_NAME');
    expect(translationService.getTranslation$.calls.allArgs()).toEqual([[englishTemplate], [englishTemplate]]);
  });

  it('should not reset the shared field when the delegated label component is destroyed', () => {
    comp.caseField.hint_text = 'Hint for ${personName}';
    fixture.detectChanges();
    translationService.setLanguage('cy');
    translationResult.next(welshTemplate);
    fixture.detectChanges();

    comp.showLabel = false;
    fixture.detectChanges();

    expect(comp.caseField.label).toBe('Cysylltwch a CURRENT_NAME');
    expect(comp.caseField.hint_text).toBe('Hint for CURRENT_NAME');
    expect(comp.caseField.isTranslated).toBe(true);
    expect(comp.caseField.labelRequiresInterpolation).toBe(true);
  });

  it('should find the owner through the real dynamic read renderer', async () => {
    comp.useDynamicRenderer = true;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    translationService.setLanguage('cy');
    translationResult.next(welshTemplate);
    fixture.detectChanges();

    expect(displayedLabel()).toBe('Cysylltwch a CURRENT_NAME');
    expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(englishTemplate);
  });
});

describe('LabelSubstitutorDirective element ownership', () => {
  const englishTemplate = 'Contact ${personName}';
  const welshTemplate = 'Cysylltwch a ${personName}';
  let fixture: ComponentFixture<OwnershipTestHostComponent>;
  let comp: OwnershipTestHostComponent;
  let translationService: MockRpxTranslationService;

  beforeEach(() => {
    translationService = new MockRpxTranslationService();
    TestBed.configureTestingModule({
      declarations: [OwnershipTestHostComponent, LabelSubstitutorDirective],
      providers: [
        FieldsUtils,
        FormatTranslatorService,
        PlaceholderService,
        { provide: RpxTranslationService, useValue: translationService }
      ]
    });
    fixture = TestBed.createComponent(OwnershipTestHostComponent);
    comp = fixture.componentInstance;
    comp.outerField = field('RepeatedId', null, { id: 'Label', type: 'Label' }, englishTemplate, 'Hint for ${personName}');
    comp.middleField = comp.outerField;
    comp.innerField = comp.outerField;
  });

  it('should find the same-field owner past an ancestor handling a different object with the same ID', () => {
    comp.middleField = field('RepeatedId', null, { id: 'Label', type: 'Label' }, englishTemplate);
    comp.middleElements = ['label'];
    fixture.detectChanges();

    expect(comp.outerField.label).toBe('Contact OUTER_NAME');
    expect(comp.middleField.label).toBe('Contact MIDDLE_NAME');
    translationService.setLanguage('cy');
    translationService.translationResult.next(welshTemplate);
    fixture.detectChanges();

    expect(comp.outerField.label).toBe('Cysylltwch a OUTER_NAME');
    expect(comp.middleField.label).toBe('Cysylltwch a MIDDLE_NAME');
    expect(comp.innerField).toBe(comp.outerField);
    expect(translationService.getTranslation$.calls.allArgs()).toEqual([[englishTemplate], [englishTemplate]]);
  });

  it('should process an independent value without resetting ancestor-owned labels or hints', () => {
    comp.outerElements = ['label'];
    comp.middleElements = ['hint_text'];
    comp.innerElements = ['label', 'hint_text', 'value'];
    comp.innerField.value = 'Value for ${personName}';
    fixture.detectChanges();

    expect(comp.innerField.label).toBe('Contact OUTER_NAME');
    expect(comp.innerField.hint_text).toBe('Hint for MIDDLE_NAME');
    expect(comp.innerField.value).toBe('Value for INNER_NAME');
    expect(comp.innerField.labelRequiresInterpolation).toBe(true);

    translationService.setLanguage('cy');
    translationService.translationResult.next(welshTemplate);
    fixture.detectChanges();
    expect(comp.innerField.label).toBe('Cysylltwch a OUTER_NAME');
    expect(comp.innerField.isTranslated).toBe(true);
    expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(englishTemplate);

    comp.showInner = false;
    fixture.detectChanges();
    expect(comp.outerField.label).toBe('Cysylltwch a OUTER_NAME');
    expect(comp.outerField.hint_text).toBe('Hint for MIDDLE_NAME');
    expect(comp.outerField.isTranslated).toBe(true);
    expect(comp.outerField.labelRequiresInterpolation).toBe(true);
  });

  it('should allow an inner label owner to process NOCACHE when the ancestor owns only hints', () => {
    comp.outerElements = ['hint_text'];
    comp.innerElements = ['label'];
    comp.outerField.label = 'Contact ${personName[NOCACHE]}';
    fixture.detectChanges();

    expect(comp.innerField.label).toBe('Contact INNER_NAME');
    expect(comp.innerField.noCacheLabel).toBe(englishTemplate);
    expect(comp.innerField.originalLabel).toBe(englishTemplate);
    expect(comp.innerField.hint_text).toBe('Hint for OUTER_NAME');
    expect(comp.innerField.labelRequiresInterpolation).toBe(true);
  });
});

describe('LabelSubstitutorDirective', () => {

  let comp: TestHostComponent;
  let fixture: ComponentFixture<TestHostComponent>;
  let de: DebugElement;
  let labelEl: HTMLElement;
  let hintEl: HTMLElement;
  let valueEl: HTMLElement;
  let placeholderService: any;
  let mockTranslationPipe: any;

  beforeEach(() => {
    placeholderService = createSpyObj<PlaceholderService>('placeholderService', ['resolvePlaceholders', 'hasPlaceholders']);
    placeholderService.hasPlaceholders.and.callFake(text => new PlaceholderService().hasPlaceholders(text));
    mockTranslationPipe = createSpyObj<RpxTranslatePipe>('RpxTranslatePipe', ['transform']);

    TestBed.configureTestingModule({
      imports: [FormsModule, ReactiveFormsModule],
      declarations: [LabelSubstitutorDirective, TestHostComponent],
      providers: [
        FieldsUtils,
        FormatTranslatorService,
        { provide: RpxTranslatePipe, useValue: mockTranslationPipe },
        { provide: RpxTranslationService, useClass: MockRpxTranslationService },
        RpxTranslationConfig,
        HttpClient,
        HttpHandler,
        ChangeDetectorRef,
        { provide: PlaceholderService, useValue: placeholderService }]
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    comp = fixture.componentInstance;
    de = fixture.debugElement;
    labelEl = de.query(By.css('tr> td:nth-child(1)')).nativeElement;
    hintEl = de.query(By.css('tr> td:nth-child(2)')).nativeElement;
    valueEl = de.query(By.css('tr> td:nth-child(3)')).nativeElement;
  });

  describe('simple type fields', () => {

    it('should display elements', () => {
      const label = 'Label B with valueA=${LabelA} and valueA=${LabelA}:1';
      const hintText = 'Label B with valueA=${LabelA} and valueA=${LabelA}:2';
      const value = 'Label B with valueA=${LabelA} and valueA=${LabelA}:3';
      comp.caseField = textField('LabelB', value, label, hintText);
      comp.caseFields = [comp.caseField];

      placeholderService.resolvePlaceholders.and
        .returnValues(
          'Label B with valueA=ValueA and valueA=ValueA:1',
          'Label B with valueA=ValueA and valueA=ValueA:2',
          'Label B with valueA=ValueA and valueA=ValueA:3');
      fixture.detectChanges();

      expect(labelEl.innerText).toBe('Label B with valueA=ValueA and valueA=ValueA:1');
      expect(hintEl.innerText).toBe('Label B with valueA=ValueA and valueA=ValueA:2');
      expect(valueEl.innerText).toBe('Label B with valueA=ValueA and valueA=ValueA:3');
    });

    it('should display undefined elements', () => {
      const label = null;
      const hintText = null;
      const value = null;
      comp.caseField = textField('LabelB', value, label, hintText);
      comp.caseFields = [comp.caseField];

      placeholderService.resolvePlaceholders.and.returnValues(label, hintText, value);
      fixture.detectChanges();

      expect(labelEl.innerText).toBe('');
      expect(hintEl.innerText).toBe('');
      expect(valueEl.innerText).toBe('');
    });

    it('should pass unsubstituted text to translation service', () => {
      const label = 'English text with a ${placeholder} which should be translated';
      const transLabel = 'Welsh text with a REPLACEMENT in it';
      const hintText = '';
      const value = '';
      const translationService = TestBed.inject(RpxTranslationService) as unknown as MockRpxTranslationService;
      comp.caseField = textField('LabelB', value, label, hintText);
      comp.caseFields = [comp.caseField];
      translationService.setLanguage('cy');

      placeholderService.resolvePlaceholders.and.callFake((_fields: object, text: string) =>
        text?.replace('${placeholder}', 'REPLACEMENT')
      );
      translationService.translationResult.next('Welsh text with a ${placeholder} in it');
      fixture.detectChanges();
      expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(label);
      expect(mockTranslationPipe.transform).not.toHaveBeenCalled();
      expect(labelEl.innerText).toBe(transLabel);
      expect(hintEl.innerText).toBe('');
      expect(valueEl.innerText).toBe('');
    });

    it('should display empty elements', () => {
      const label = '';
      const hintText = '';
      const value = '';
      comp.caseField = textField('LabelB', value, label, hintText);
      comp.caseFields = [comp.caseField];

      placeholderService.resolvePlaceholders.and.returnValues(label, hintText, value);
      fixture.detectChanges();

      expect(labelEl.innerText).toBe('');
      expect(hintEl.innerText).toBe('');
      expect(valueEl.innerText).toBe('');
    });

    it('should use elementsToSubstitute to select which caseField elements we substitute', () => {
      const label = 'Some label';
      const hintText = 'Some hint text';
      const value = 'Some value';
      comp.caseField = textField('LabelB', value, label, hintText);
      comp.caseFields = [comp.caseField];
      comp.elementsToSubstitute = ['value'];

      placeholderService.resolvePlaceholders.and.returnValues('updated value');
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(label);
      expect(hintEl.innerText).toBe(hintText);
      expect(valueEl.innerText).toBe('updated value');
    });

    it('should pass case field value to substitute label when case field value but no form field value present', () => {
      const label = 'someLabel ${LabelA}:';
      comp.caseField = textField('LabelB', undefined, label);
      comp.caseFields = [comp.caseField, field('LabelA', 'ValueA', '')];
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: undefined, LabelA: 'ValueA' }, label);
    });

    it('should pass form value to substitute label if both case field and form values exist for same field', () => {
      const label = 'someLabel ${LabelA}';
      comp.caseField = textField('LabelB', '', label);
      comp.caseFields = [comp.caseField, field('LabelA', 'ValueA1', '')];
      comp.formGroup = new FormGroup({
        LabelA: new FormControl('ValueA2'),
      });
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: 'ValueA2' }, label);
    });

    it('should pass correct values when both form field and case field values present for different fields', () => {
      const label = 'someLabel ${LabelA}';
      comp.caseField = textField('LabelB', '', label);
      comp.caseFields = [comp.caseField, textField('LabelD', 'ValueD', '')];
      comp.formGroup = new FormGroup({
        LabelA: new FormControl('ValueA'),
        LabelC: new FormControl('ValueC')
      });
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders)
        .toHaveBeenCalledWith({ LabelB: '', LabelA: 'ValueA', LabelC: 'ValueC', LabelD: 'ValueD' }, label);
    });
  });

  describe('list type fields', () => {
    const LABEL = 'someLabel ${LabelA}';
    const init = (type: string, value: any, items: string[], labelAValue?: any): void => {
      comp.caseField = textField('LabelB', '', LABEL);
      comp.caseFields = [comp.caseField, field('LabelA', value, {
        id: 'LabelA',
        type,
        fixed_list_items: items.map(item => {
          return { code: `Value${item}`, label: `Option ${item}` };
        })
      }, '')];
      if (labelAValue) {
        comp.formGroup = new FormGroup({
          LabelA: new FormControl(labelAValue)
        });
      }
      fixture.detectChanges();
    };

    ['FixedList', 'FixedRadioList'].forEach(listType => {
      describe(`${listType} fields`, () => {
        const ITEMS = ['A', 'C'];
        it('should pass form field value when field is not read only and no case field value but form field value present', () => {
          init(listType, '', ITEMS, 'ValueA');
          expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: 'Option A' }, LABEL);
        });

        it('should pass case field value when field is read only and no form field but case field value present', () => {
          init(listType, 'ValueC', ITEMS);
          expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: 'Option C' }, LABEL);
        });

        it('should pass field form value when field is not read only and both form and case field values present', () => {
          init(listType, 'ValueC', ITEMS, 'ValueA');
          expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: 'Option A' }, LABEL);
        });
      });
    });

    describe('MultiSelectList fields', () => {
      const FIELD_TYPE = 'MultiSelectList';
      const ITEMS = ['A', 'C', 'D'];
      const expectedValue = (items: string[]): object => {
        return {
          LabelB: '',
          LabelA: items.map(item => `Value${item}`),
          [`LabelA${FieldsUtils.LABEL_SUFFIX}`]: items.map(item => `Option ${item}`)
        };
      };

      it('should pass form field value when field is not read only and no case field value but form field value present', () => {
        init(FIELD_TYPE, '', ITEMS, ['ValueA', 'ValueD']);
        expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith(
          expectedValue(['A', 'D']),
          LABEL
        );
      });

      it('should pass case field value when field is read only and no form field but case field value present', () => {
        init(FIELD_TYPE, ['ValueC', 'ValueD'], ITEMS);
        expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith(
          expectedValue(['C', 'D']),
          LABEL
        );
      });

      it('should pass field form value when field is not read only and both form and case field values present', () => {
        init(FIELD_TYPE, 'ValueC', ITEMS, ['ValueA', 'ValueC']);
        expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith(
          expectedValue(['A', 'C']),
          LABEL
        );
      });
    });
  });

  describe('MoneyGBP type fields', () => {
    const LABEL = 'someLabel ${LabelA}';
    const init = (value: string, labelAValue?: string): void => {
      comp.caseField = textField('LabelB', '', LABEL);
      comp.caseFields = [comp.caseField, field('LabelA', value, {
        id: 'LabelA',
        type: 'MoneyGBP'
      }, '')];
      if (labelAValue) {
        comp.formGroup = new FormGroup({
          LabelA: new FormControl(labelAValue)
        });
      }
      fixture.detectChanges();
    };

    it('should pass empty value for null MoneyGBP', () => {
      init(null);
      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: null }, LABEL);
    });

    it('should pass case field value with MoneyGBP when case field value but no form field value present', () => {
      init('20055');
      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: '£200.55' }, LABEL);
    });

    it('should pass form field value with MoneyGBP when form field value but no case field value present', () => {
      init('', '20055');
      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: '£200.55' }, LABEL);
    });

    it('should pass form field value with MoneyGBP when both form and case field values present', () => {
      const label = 'someLabel ${LabelA}';
      comp.caseField = textField('LabelB', '', label);
      comp.caseFields = [comp.caseField, field('LabelA', '99999', {
        id: 'LabelA',
        type: 'MoneyGBP'
      }, '')];
      comp.formGroup = new FormGroup({
        LabelA: new FormControl('20055')
      });
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: '£200.55' }, label);
    });
  });

  describe('Date type fields', () => {

    it('should pass case field value with Date when case field value but no form field value present', () => {
      const label = 'someLabel ${LabelA}';
      comp.caseField = textField('LabelB', '', label);
      comp.caseFields = [comp.caseField, field('LabelA', '2018-03-07', {
        id: 'LabelA',
        type: 'Date'
      }, '')];
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: '7 Mar 2018' }, label);
    });

    it('should pass form field value with Date when form field value but no case field value present', () => {
      const label = 'someLabel ${LabelA}';
      comp.caseField = textField('LabelB', '', label);
      comp.caseFields = [comp.caseField, field('LabelA', '', {
        id: 'LabelA',
        type: 'Date'
      }, '')];
      comp.formGroup = new FormGroup({
        LabelA: new FormControl('2018-03-07')
      });
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: '7 Mar 2018' }, label);
    });

    it('should pass form field value with Date when both form and case field values present', () => {
      const label = 'someLabel ${LabelA}';
      comp.caseField = textField('LabelB', '', label);
      comp.caseFields = [comp.caseField, field('LabelA', '2018-03-07', {
        id: 'LabelA',
        type: 'Date'
      }, '')];
      comp.formGroup = new FormGroup({
        LabelA: new FormControl('2018-03-07')
      });
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: '7 Mar 2018' }, label);
    });

    it('should pass form field value with invalid date when both form and case field values present', () => {
      const label = 'someLabel ${LabelA}';
      comp.caseField = textField('LabelB', '', label);
      comp.caseFields = [comp.caseField, field('LabelA', 'bob', {
        id: 'LabelA',
        type: 'Date'
      }, '')];
      comp.formGroup = new FormGroup({
        LabelA: new FormControl('bob')
      });
      fixture.detectChanges();

      // EUI-2667. Changing this to expect a null as the DatePipe will no
      // longer simply throw an exception for an invalid date and will
      // attempt to parse what's passed in as a date. This is to overcome
      // collections of dates being passed through twice.
      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: null }, label);
    });
  });

  describe('Collection type fields', () => {

    it('should pass form field value with comma delimited text items when case field value but no form field value present', () => {
      const label = 'someLabel ${LabelA}';
      comp.caseField = textField('LabelB', '', label);
      const VALUES = [
        {
          value: 'Pierre',
        },
        {
          value: 'Paul',
        },
        {
          value: 'Jacques',
        }
      ];
      comp.caseFields = [comp.caseField, field('LabelA', VALUES, {
        id: 'LabelA',
        type: 'Collection',
        collection_field_type: {
          id: 'Text',
          type: 'Text'
        }
      }, '')];
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: VALUES }, label);
    });

    it('should pass form field value with comma delimited text items when form field value but no case field value present', () => {
      const label = 'someLabel ${LabelA}';
      comp.caseField = textField('LabelB', '', label);
      const VALUES = [
        {
          value: 'Pierre',
        },
        {
          value: 'Paul',
        },
        {
          value: 'Jacques',
        }
      ];
      comp.caseFields = [comp.caseField, field('LabelA', [], {
        id: 'LabelA',
        type: 'Collection',
        collection_field_type: {
          id: 'Text',
          type: 'Text'
        }
      }, '')];
      comp.formGroup = new FormGroup({
        LabelA: new FormControl(VALUES)
      });
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: VALUES }, label);
    });

    it('should pass form field value with comma delimited text items when both form and case field values present', () => {
      const label = 'someLabel ${LabelA}';
      comp.caseField = textField('LabelB', '', label);
      const VALUES = [
        {
          value: 'Pierre',
        },
        {
          value: 'Paul',
        },
        {
          value: 'Jacques',
        }
      ];
      comp.caseFields = [comp.caseField, field('LabelA', [
        {
          value: 'Tom',
        },
        {
          value: 'George',
        },
        {
          value: 'John',
        }
      ], {
        id: 'LabelA',
        type: 'Collection',
        collection_field_type: {
          id: 'Text',
          type: 'Text'
        }
      }, '')];
      comp.formGroup = new FormGroup({
        LabelA: new FormControl(VALUES)
      });
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: VALUES }, label);
    });
  });

  describe('Collection of fixed list type fields', () => {

    it('should pass form field value with comma delimited label items when case field value but no form field value present', () => {
      const label = 'someLabel ${LabelA}';
      comp.caseField = textField('LabelB', '', label);
      const VALUES = [{ value: 'ValueA' }, { value: 'ValueC' }, { value: 'ValueD' }];
      comp.caseFields = [comp.caseField, field('LabelA', VALUES, {
        id: 'LabelA',
        type: 'Collection',
        collection_field_type: {
          id: 'FixedList',
          type: 'FixedList',
          fixed_list_items: [
            {
              code: 'ValueA',
              label: 'Option A'
            },
            {
              code: 'ValueC',
              label: 'Option C'
            },
            {
              code: 'ValueD',
              label: 'Option D'
            }
          ]
        }
      }, '')];
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: VALUES }, label);
    });

    it('should pass form field value with comma delimited label items when form field value but no case field value present', () => {
      const label = 'someLabel ${LabelA}';
      comp.caseField = textField('LabelB', '', label);
      const VALUES = [{ value: 'ValueA' }, { value: 'ValueC' }, { value: 'ValueD' }];
      comp.caseFields = [comp.caseField, field('LabelA', [], {
        id: 'LabelA',
        type: 'Collection',
        collection_field_type: {
          id: 'FixedList',
          type: 'FixedList',
          fixed_list_items: [
            {
              code: 'ValueA',
              label: 'Option A'
            },
            {
              code: 'ValueC',
              label: 'Option C'
            },
            {
              code: 'ValueD',
              label: 'Option D'
            }
          ]
        }
      }, '')];
      comp.formGroup = new FormGroup({
        LabelA: new FormControl(VALUES)
      });
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: VALUES }, label);
    });

    it('should pass form field value with comma delimited label items when both form and case field values present', () => {
      const label = 'someLabel ${LabelA}';
      comp.caseField = textField('LabelB', '', label);
      const VALUES = [{ value: 'ValueA' }, { value: 'ValueC' }, { value: 'ValueD' }];
      comp.caseFields = [comp.caseField, field('LabelA', [{ value: 'ValueD' }, { value: 'ValueD' }, { value: 'ValueD' }], {
        id: 'LabelA',
        type: 'Collection',
        collection_field_type: {
          id: 'FixedList',
          type: 'FixedList',
          fixed_list_items: [
            {
              code: 'ValueA',
              label: 'Option A'
            },
            {
              code: 'ValueC',
              label: 'Option C'
            },
            {
              code: 'ValueD',
              label: 'Option D'
            }
          ]
        }
      }, '')];
      comp.formGroup = new FormGroup({
        LabelA: new FormControl(VALUES)
      });
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: VALUES }, label);
    });
  });

  describe('Collection of MoneyGBP type fields', () => {

    it('should pass form field value with comma delimited label items when case field value but no form field value present', () => {
      const label = 'someLabel ${LabelA}';
      comp.caseField = textField('LabelB', '', label);
      const RAW_VALUES = [{ value: '12345' }, { value: '34888' }, { value: '9944521' }];
      const TRANSFORMED_VALUES = [{ value: '£123.45' }, { value: '£348.88' }, { value: '£99,445.21' }];
      comp.caseFields = [comp.caseField, field('LabelA', RAW_VALUES, {
        id: 'LabelA',
        type: 'Collection',
        collection_field_type: {
          id: 'MoneyGBP',
          type: 'MoneyGBP'
        }
      }, '')];
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: TRANSFORMED_VALUES }, label);
    });

    it('should pass form field value with comma delimited label items when form field value but no case field value present', () => {
      const label = 'someLabel ${LabelA}';
      comp.caseField = textField('LabelB', '', label);
      const RAW_VALUES = [{ value: '12345' }, { value: '34888' }, { value: '9944521' }];
      const TRANSFORMED_VALUES = [{ value: '£123.45' }, { value: '£348.88' }, { value: '£99,445.21' }];
      comp.caseFields = [comp.caseField, field('LabelA', [], {
        id: 'LabelA',
        type: 'Collection',
        collection_field_type: {
          id: 'MoneyGBP',
          type: 'MoneyGBP'
        }
      }, '')];
      comp.formGroup = new FormGroup({
        LabelA: new FormControl(RAW_VALUES)
      });
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: TRANSFORMED_VALUES }, label);
    });

    it('should pass form field value with comma delimited label items when both form and case field values present', () => {
      const label = 'someLabel ${LabelA}';
      comp.caseField = textField('LabelB', '', label);
      const RAW_VALUES = [{ value: '12345' }, { value: '34888' }, { value: '9944521' }];
      const TRANSFORMED_VALUES = [{ value: '£123.45' }, { value: '£348.88' }, { value: '£99,445.21' }];
      comp.caseFields = [comp.caseField, field('LabelA', [{ value: 'ValueD' }, { value: 'ValueD' }, { value: 'ValueD' }], {
        id: 'LabelA',
        type: 'Collection',
        collection_field_type: {
          id: 'MoneyGBP',
          type: 'MoneyGBP'
        }
      }, '')];
      comp.formGroup = new FormGroup({
        LabelA: new FormControl(RAW_VALUES)
      });
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: TRANSFORMED_VALUES }, label);
    });
  });

  describe('Collection of Date type fields', () => {

    it('should pass form field value with comma delimited label items when case field value but no form field value present', () => {
      const label = 'someLabel ${LabelA}';
      comp.caseField = textField('LabelB', '', label);
      const RAW_VALUES = [{ value: '2018-03-07' }, { value: '2015-02-22' }, { value: '2017-12-12' }];
      const TRANSFORMED_VALUES = [{ value: '7 Mar 2018' }, { value: '22 Feb 2015' }, { value: '12 Dec 2017' }];
      comp.caseFields = [comp.caseField, field('LabelA', RAW_VALUES, {
        id: 'LabelA',
        type: 'Collection',
        collection_field_type: {
          id: 'Date',
          type: 'Date'
        }
      }, '')];
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: TRANSFORMED_VALUES }, label);
    });

    it('should pass form field value with comma delimited label items when form field value but no case field value present', () => {
      const label = 'someLabel ${LabelA}';
      comp.caseField = textField('LabelB', '', label);
      const RAW_VALUES = [{ value: '2018-03-07' }, { value: '2015-02-22' }, { value: '2017-12-12' }];
      const TRANSFORMED_VALUES = [{ value: '7 Mar 2018' }, { value: '22 Feb 2015' }, { value: '12 Dec 2017' }];
      comp.caseFields = [comp.caseField, field('LabelA', [], {
        id: 'LabelA',
        type: 'Collection',
        collection_field_type: {
          id: 'Date',
          type: 'Date'
        }
      }, '')];
      comp.formGroup = new FormGroup({
        LabelA: new FormControl(RAW_VALUES)
      });
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: TRANSFORMED_VALUES }, label);
    });

    it('should pass form field value with comma delimited label items when both form and case field values present', () => {
      const label = 'someLabel ${LabelA}';
      comp.caseField = textField('LabelB', '', label);
      const RAW_VALUES = [{ value: '2018-03-07' }, { value: '2015-02-22' }, { value: '2017-12-12' }];
      const TRANSFORMED_VALUES = [{ value: '7 Mar 2018' }, { value: '22 Feb 2015' }, { value: '12 Dec 2017' }];
      comp.caseFields = [comp.caseField, field('LabelA', [{ value: 'ValueD' }, { value: 'ValueD' }, { value: 'ValueD' }], {
        id: 'LabelA',
        type: 'Collection',
        collection_field_type: {
          id: 'Date',
          type: 'Date'
        }
      }, '')];
      comp.formGroup = new FormGroup({
        LabelA: new FormControl(RAW_VALUES)
      });
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith({ LabelB: '', LabelA: TRANSFORMED_VALUES }, label);
    });
  });

  describe('Language change and translation functionality', () => {
    let translationService: MockRpxTranslationService;
    const englishTemplate = 'English text with ${LabelA} placeholder';
    const englishResolved = 'English text with ValueA placeholder';
    const welshTemplate = 'Welsh text with ${LabelA} placeholder';
    const welshResolved = 'Welsh text with ValueA placeholder';

    beforeEach(() => {
      translationService = TestBed.inject(RpxTranslationService) as unknown as MockRpxTranslationService;
      comp.caseField = textField('LabelB', '', englishTemplate);
      comp.caseFields = [comp.caseField, textField('LabelA', 'ValueA', '')];

      // Resolve by input text so later translation emissions do not depend on call order.
      placeholderService.resolvePlaceholders.and.callFake((_fields: object, text: string) => {
        if (text === englishTemplate) {
          return englishResolved;
        }
        if (text === welshTemplate) {
          return welshResolved;
        }
        return text;
      });
      translationService.translationResult.next(englishTemplate);
    });

    it('should render English locally without requesting a translation', () => {
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(englishResolved);
      expect(comp.caseField.isTranslated).toBe(false);
      expect(comp.caseField.labelRequiresInterpolation).toBe(true);
      expect(translationService.getTranslation$).not.toHaveBeenCalled();
    });

    it('should classify the original template even when resolution leaves the text unchanged', () => {
      placeholderService.resolvePlaceholders.and.callFake((_fields: object, text: string) => text);
      translationService.setLanguage('cy');
      fixture.detectChanges();

      expect(comp.caseField.label).toBe(englishTemplate);
      expect(comp.caseField.labelRequiresInterpolation).toBe(true);
      expect(comp.caseField.isTranslated).toBe(false);
      expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(englishTemplate);
      expect(mockTranslationPipe.transform).not.toHaveBeenCalled();
    });

    it('should classify a template even when the referenced value is missing', () => {
      const template = 'Fee is ${missingFeeAmount}';
      comp.caseField.label = template;
      placeholderService.resolvePlaceholders.and.callFake((fields: object, text: string) =>
        new PlaceholderService().resolvePlaceholders(fields, text)
      );
      fixture.detectChanges();

      expect(comp.caseField.label).toBe('Fee is ');
      expect(comp.caseField.originalLabel).toBe(template);
      expect(comp.caseField.labelRequiresInterpolation).toBe(true);
      expect(comp.caseField.isTranslated).toBe(false);
      expect(translationService.getTranslation$).not.toHaveBeenCalled();
    });

    it('should classify a previously interpolated label using its original template', () => {
      comp.caseField.originalLabel = englishTemplate;
      comp.caseField.label = englishResolved;
      fixture.detectChanges();

      expect(comp.caseField.label).toBe(englishResolved);
      expect(comp.caseField.labelRequiresInterpolation).toBe(true);
      expect(comp.caseField.originalLabel).toBe(englishTemplate);
    });

    it('should not classify a label when only other elements are selected for substitution', () => {
      comp.elementsToSubstitute = ['hint_text'];
      fixture.detectChanges();

      expect(comp.caseField.label).toBe(englishTemplate);
      expect(comp.caseField.labelRequiresInterpolation).toBe(false);
      expect(translationService.getTranslation$).not.toHaveBeenCalled();
    });

    it('should update the displayed label when Welsh arrives after the initial English emission', () => {
      fixture.detectChanges();
      translationService.setLanguage('cy');
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(englishResolved);
      expect(comp.caseField.isTranslated).toBe(false);
      expect(comp.caseField.labelRequiresInterpolation).toBe(true);
      expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(englishTemplate);

      translationService.translationResult.next(englishTemplate + ' [Translation in progress]');
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(englishResolved);
      expect(comp.caseField.isTranslated).toBe(false);

      // Simulate the result arriving later, without recreating the component.
      translationService.translationResult.next(welshTemplate);
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(welshResolved);
      expect(comp.caseField.isTranslated).toBe(true);
      expect(comp.caseField.labelRequiresInterpolation).toBe(true);
      expect(comp.caseField.originalLabel).toBe(englishTemplate);
      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith(
        jasmine.objectContaining({ LabelA: 'ValueA' }),
        welshTemplate
      );
      expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(englishTemplate);
      expect(mockTranslationPipe.transform).not.toHaveBeenCalled();
    });

    it('should use a cached Welsh template when Welsh is selected before initialisation', () => {
      translationService.setLanguage('cy');
      translationService.translationResult.next(welshTemplate);
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(welshResolved);
      expect(comp.caseField.isTranslated).toBe(true);
      expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(englishTemplate);
    });

    [false, true].forEach(cached => {
      it(`should complete after a usable Welsh result and ignore later emissions (cached=${cached})`, () => {
        translationService.setLanguage('cy');
        if (cached) {
          translationService.translationResult.next(welshTemplate);
        }
        fixture.detectChanges();

        const directive = de.query(By.directive(LabelSubstitutorDirective)).injector.get(LabelSubstitutorDirective);
        if (!cached) {
          expect(directive['templateTranslationSubscription'].closed).toBe(false);
          translationService.translationResult.next(welshTemplate);
          fixture.detectChanges();
        }

        expect(directive['templateTranslationSubscription'].closed).toBe(true);
        expect(labelEl.innerText).toBe(welshResolved);
        placeholderService.resolvePlaceholders.calls.reset();

        translationService.translationResult.next(englishTemplate);
        translationService.translationResult.next(welshTemplate);
        translationService.translationResult.next('Another Welsh ${LabelA}');
        fixture.detectChanges();

        expect(labelEl.innerText).toBe(welshResolved);
        expect(comp.caseField.isTranslated).toBe(true);
        expect(comp.caseField.labelRequiresInterpolation).toBe(true);
        expect(placeholderService.resolvePlaceholders).not.toHaveBeenCalled();
        expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(englishTemplate);
      });
    });

    it('should keep English locally when the service returns an English fallback', () => {
      fixture.detectChanges();
      translationService.setLanguage('cy');
      translationService.translationResult.next(englishTemplate + ' [Translation in progress]');
      translationService.translationResult.next(englishTemplate);
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(englishResolved);
      expect(comp.caseField.isTranslated).toBe(false);
      expect(comp.caseField.labelRequiresInterpolation).toBe(true);
      expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(englishTemplate);
      expect(mockTranslationPipe.transform).not.toHaveBeenCalled();
    });

    it('should ignore empty translation emissions while keeping the subscription active', () => {
      fixture.detectChanges();
      translationService.setLanguage('cy');
      translationService.translationResult.next('');
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(englishResolved);
      expect(comp.caseField.isTranslated).toBe(false);

      translationService.translationResult.next(welshTemplate);
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(welshResolved);
      expect(comp.caseField.isTranslated).toBe(true);
    });

    it('should keep English locally if the translated template cannot be resolved', () => {
      fixture.detectChanges();
      translationService.setLanguage('cy');
      placeholderService.resolvePlaceholders.and.callFake((_fields: object, text: string) =>
        text === welshTemplate ? '' : text
      );
      translationService.translationResult.next(welshTemplate);
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(englishResolved);
      expect(comp.caseField.isTranslated).toBe(false);
      expect(comp.caseField.labelRequiresInterpolation).toBe(true);
      expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(englishTemplate);

      const directive = de.query(By.directive(LabelSubstitutorDirective)).injector.get(LabelSubstitutorDirective);
      expect(directive['templateTranslationSubscription'].closed).toBe(false);

      placeholderService.resolvePlaceholders.and.callFake((_fields: object, text: string) =>
        text === welshTemplate ? welshResolved : text
      );
      translationService.translationResult.next(welshTemplate);
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(welshResolved);
      expect(comp.caseField.isTranslated).toBe(true);
      expect(directive['templateTranslationSubscription'].closed).toBe(true);
    });

    it('should handle hint_text during language changes', () => {
      const initialHint = 'Initial hint with ${LabelA}';
      comp.caseField.hint_text = initialHint;
      placeholderService.resolvePlaceholders.and.callFake((_fields: object, text: string) =>
        text?.replace('${LabelA}', 'ValueA')
      );
      fixture.detectChanges();

      comp.caseField.hint_text = 'Modified hint';
      translationService.setLanguage('cy');
      fixture.detectChanges();

      expect(comp.caseField.hint_text).toBe('Initial hint with ValueA');
      expect(hintEl.innerText).toBe('Initial hint with ValueA');
    });

    it('should leave labels without placeholders to the render layer', () => {
      const label = 'Simple label without placeholders';
      comp.caseField.label = label;
      comp.elementsToSubstitute = ['label'];
      translationService.setLanguage('cy');
      fixture.detectChanges();

      expect(placeholderService.resolvePlaceholders).not.toHaveBeenCalled();
      expect(translationService.getTranslation$).not.toHaveBeenCalled();
      expect(comp.caseField.label).toBe(label);
      expect(comp.caseField.isTranslated).toBe(false);
      expect(comp.caseField.labelRequiresInterpolation).toBe(false);
    });

    it('should still interpolate hints and values when the label is static', () => {
      comp.caseField.label = 'Static label';
      comp.caseField.hint_text = 'Hint for ${LabelA}';
      comp.caseField.value = 'Value for ${LabelA}';
      placeholderService.resolvePlaceholders.and.callFake((_fields: object, text: string) =>
        text?.replace('${LabelA}', 'ValueA')
      );
      translationService.setLanguage('cy');
      fixture.detectChanges();

      expect(comp.caseField.label).toBe('Static label');
      expect(comp.caseField.hint_text).toBe('Hint for ValueA');
      expect(comp.caseField.value).toBe('Value for ValueA');
      expect(comp.caseField.labelRequiresInterpolation).toBe(false);
      expect(translationService.getTranslation$).not.toHaveBeenCalled();
      expect(placeholderService.resolvePlaceholders).not.toHaveBeenCalledWith(jasmine.anything(), 'Static label');
    });

    it('should preserve the original template across repeated language switches', () => {
      fixture.detectChanges();
      translationService.setLanguage('cy');
      translationService.translationResult.next(welshTemplate);
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(welshResolved);
      expect(comp.caseField.originalLabel).toBe(englishTemplate);

      translationService.setLanguage('en');
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(englishResolved);
      expect(comp.caseField.originalLabel).toBe(englishTemplate);
      expect(comp.caseField.isTranslated).toBe(false);

      translationService.translationResult.next(englishTemplate);
      translationService.setLanguage('cy');
      translationService.translationResult.next(welshTemplate);
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(welshResolved);
      expect(comp.caseField.originalLabel).toBe(englishTemplate);
      expect(translationService.getTranslation$.calls.allArgs()).toEqual([
        [englishTemplate], [englishTemplate]
      ]);
    });

    it('should restore originalLabel when it has been cleared before a language change', () => {
      fixture.detectChanges();
      comp.caseField.label = englishTemplate;
      comp.caseField.originalLabel = undefined;

      translationService.setLanguage('cy');
      translationService.translationResult.next(welshTemplate);
      fixture.detectChanges();

      expect(comp.caseField.originalLabel).toBe(englishTemplate);
      expect(labelEl.innerText).toBe(welshResolved);
      expect(comp.caseField.isTranslated).toBe(true);
      expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(englishTemplate);
    });

    it('should request only the original template when a label has already been interpolated', () => {
      comp.caseField.label = englishResolved;
      comp.caseField.originalLabel = englishTemplate;
      translationService.setLanguage('cy');
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(englishResolved);
      expect(comp.caseField.labelRequiresInterpolation).toBe(true);
      expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(englishTemplate);

      translationService.translationResult.next(welshTemplate);
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(welshResolved);
      expect(comp.caseField.originalLabel).toBe(englishTemplate);
      expect(comp.caseField.isTranslated).toBe(true);
      expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(englishTemplate);
      expect(mockTranslationPipe.transform).not.toHaveBeenCalled();
    });

    it('should request only the original solicitor template, even when a complete-sentence translation could exist', () => {
      const original = '**Enter the details of ${ApplicantLabel} solicitor**.';
      const interpolated = '**Enter the details of the applicant’s solicitor**.';
      const brokenWelsh = '**Rhowch fanylion cyfreithiwr y ${ApplicantLabel}';

      // Represent the field state when returning to an already-interpolated page.
      comp.caseField = field('SolicitorLabel', '', {
        id: 'SolicitorLabel',
        type: 'Label'
      }, interpolated);
      comp.caseField.originalLabel = original;
      comp.caseFields = [comp.caseField, textField('ApplicantLabel', null)];
      comp.formGroup = new FormGroup({
        ApplicantLabel: new FormControl('the applicant’s')
      });
      placeholderService.resolvePlaceholders.and.callFake(
        (fields: { ApplicantLabel?: string }, text: string) =>
          text?.replace('${ApplicantLabel}', fields.ApplicantLabel || '')
      );

      translationService.translationResult.next(original);
      translationService.setLanguage('cy');
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(interpolated);
      expect(comp.caseField.labelRequiresInterpolation).toBe(true);
      expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(original);

      translationService.translationResult.next(brokenWelsh);
      fixture.detectChanges();

      expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(original);
      expect(translationService.getTranslation$).not.toHaveBeenCalledWith(interpolated);
      expect(mockTranslationPipe.transform).not.toHaveBeenCalled();
      expect(comp.caseField.originalLabel).toBe(original);
      expect(comp.caseField.labelRequiresInterpolation).toBe(true);
    });

    it('should keep an existing English label when the original template can no longer be resolved', () => {
      const originalTemplate = '${tseAdmReplyTableMarkUp}';
      const resolvedTable = '|Application|Change personal details|';
      comp.caseField = field('tseAdmReplyTableLabel', '', {
        id: 'tseAdmReplyTableLabel',
        type: 'Label'
      }, resolvedTable);
      comp.caseField.originalLabel = originalTemplate;
      comp.caseFields = [comp.caseField, textField('tseAdmReplyTableMarkUp', null, '')];
      placeholderService.resolvePlaceholders.and.callFake((_fields: object, text: string) =>
        text === originalTemplate ? '' : text || ''
      );
      fixture.detectChanges();

      expect(comp.caseField.label).toBe(resolvedTable);
      expect(comp.caseField.isTranslated).toBe(false);
      expect(comp.caseField.labelRequiresInterpolation).toBe(true);
      expect(translationService.getTranslation$).not.toHaveBeenCalled();
    });

    it('should cancel the pending subscription when switching back to English', () => {
      fixture.detectChanges();
      translationService.setLanguage('cy');
      const directive = de.query(By.directive(LabelSubstitutorDirective)).injector.get(LabelSubstitutorDirective);
      const pendingTranslation = directive['templateTranslationSubscription'];

      translationService.setLanguage('en');
      translationService.translationResult.next(welshTemplate);
      fixture.detectChanges();

      expect(pendingTranslation.closed).toBe(true);
      expect(labelEl.innerText).toBe(englishResolved);
      expect(comp.caseField.isTranslated).toBe(false);
      expect(comp.caseField.labelRequiresInterpolation).toBe(true);
      expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(englishTemplate);
    });

    it('should resolve delayed Welsh templates with the latest field values', () => {
      placeholderService.resolvePlaceholders.and.callFake((fields: { LabelA?: string }, text: string) =>
        text?.replace('${LabelA}', fields?.LabelA || '')
      );

      fixture.detectChanges();
      translationService.setLanguage('cy');
      fixture.detectChanges();

      comp.caseFields[1].value = 'ValueB';
      fixture.detectChanges();

      translationService.translationResult.next(welshTemplate);
      fixture.detectChanges();

      expect(labelEl.innerText).toBe('Welsh text with ValueB placeholder');
      expect(comp.caseField.isTranslated).toBe(true);
      expect(placeholderService.resolvePlaceholders).toHaveBeenCalledWith(
        jasmine.objectContaining({ LabelA: 'ValueB' }),
        welshTemplate
      );
    });

    it('should ignore emissions from a stale Welsh request after rapid language changes', () => {
      const firstRequest$ = new BehaviorSubject<string>('');
      const secondRequest$ = new BehaviorSubject<string>('');
      translationService.getTranslation$.and.returnValues(
        firstRequest$.asObservable(),
        secondRequest$.asObservable()
      );

      fixture.detectChanges();
      translationService.setLanguage('cy');
      fixture.detectChanges();

      translationService.setLanguage('en');
      fixture.detectChanges();

      translationService.setLanguage('cy');
      fixture.detectChanges();

      firstRequest$.next(welshTemplate);
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(englishResolved);
      expect(comp.caseField.isTranslated).toBe(false);

      secondRequest$.next(welshTemplate);
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(welshResolved);
      expect(comp.caseField.isTranslated).toBe(true);
      expect(translationService.getTranslation$.calls.count()).toBe(2);
    });

    it('should restore English after a completed Welsh translation', () => {
      fixture.detectChanges();
      translationService.setLanguage('cy');
      translationService.translationResult.next(welshTemplate);
      fixture.detectChanges();
      expect(labelEl.innerText).toBe(welshResolved);

      translationService.setLanguage('en');
      fixture.detectChanges();

      expect(labelEl.innerText).toBe(englishResolved);
      expect(comp.caseField.isTranslated).toBe(false);
      expect(comp.caseField.labelRequiresInterpolation).toBe(true);
      expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(englishTemplate);
    });

    it('should unsubscribe from language and translation updates on destroy', () => {
      fixture.detectChanges();
      translationService.setLanguage('cy');
      const directive = de.query(By.directive(LabelSubstitutorDirective)).injector.get(LabelSubstitutorDirective);
      const languageSubscription = directive['languageSubscription'];
      const translationSubscription = directive['templateTranslationSubscription'];
      fixture.destroy();

      expect(languageSubscription.closed).toBe(true);
      expect(translationSubscription.closed).toBe(true);
      expect(comp.caseField.label).toBe(englishTemplate);
      expect(comp.caseField.isTranslated).toBe(false);
      expect(comp.caseField.labelRequiresInterpolation).toBe(false);

      translationService.translationResult.next(welshTemplate);
      translationService.setLanguage('en');
      translationService.setLanguage('cy');

      expect(comp.caseField.label).toBe(englishTemplate);
      expect(comp.caseField.isTranslated).toBe(false);
      expect(comp.caseField.labelRequiresInterpolation).toBe(false);
      expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(englishTemplate);
    });

    it('should restore the initial hint on destroy', () => {
      const initialHint = 'Initial hint with ${LabelA}';
      comp.caseField.hint_text = initialHint;
      fixture.detectChanges();
      comp.caseField.hint_text = 'Changed hint';
      fixture.destroy();

      expect(comp.caseField.hint_text).toBe(initialHint);
    });
  });

  describe('noCacheProcessing functionality', () => {
    it('should NOT extract [NOCACHE] tag when outside placeholder pattern', () => {
      const label = '[NOCACHE]This is a label that should not be cached';
      comp.caseField = textField('TestField', '', label);
      comp.caseFields = [comp.caseField];

      placeholderService.resolvePlaceholders.and.returnValues('[NOCACHE]This is a label that should not be cached', '', '');
      fixture.detectChanges();

      // [NOCACHE] should not be processed when outside ${...}
      expect(comp.caseField.noCacheLabel).toBeUndefined();
      expect(comp.caseField.label).toBe('[NOCACHE]This is a label that should not be cached');
    });

    it('should NOT remove [NOCACHE] tag when outside placeholder pattern', () => {
      const label = 'Some text [NOCACHE]more text';
      comp.caseField = textField('TestField', '', label);
      comp.caseFields = [comp.caseField];

      placeholderService.resolvePlaceholders.and.returnValues('Some text [NOCACHE]more text', '', '');
      fixture.detectChanges();

      // [NOCACHE] should not be processed when outside ${...}
      expect(comp.caseField.noCacheLabel).toBeUndefined();
      expect(comp.caseField.label).toBe('Some text [NOCACHE]more text');
    });

    it('should handle label without [NOCACHE] tag', () => {
      const label = 'Normal label without nocache';
      comp.caseField = textField('TestField', '', label);
      comp.caseFields = [comp.caseField];

      placeholderService.resolvePlaceholders.and.returnValues(label, '', '');
      fixture.detectChanges();

      expect(comp.caseField.noCacheLabel).toBeUndefined();
      expect(comp.caseField.label).toBe(label);
    });

    it('should restore label from noCacheLabel when noCacheLabel is already set', () => {
      const originalLabel = 'Original label';
      const noCacheLabel = 'Cached label value';
      comp.caseField = textField('TestField', '', originalLabel);
      comp.caseField.noCacheLabel = noCacheLabel;
      comp.caseFields = [comp.caseField];
      comp.formGroup = new FormGroup({});

      placeholderService.resolvePlaceholders.and.returnValues(noCacheLabel, '', '');
      fixture.detectChanges();

      expect(comp.caseField.label).toBe(noCacheLabel);
    });

    it('should handle null label gracefully', () => {
      const label = null;
      comp.caseField = textField('TestField', '', label);
      comp.caseFields = [comp.caseField];

      placeholderService.resolvePlaceholders.and.returnValues(null, '', '');
      fixture.detectChanges();

      expect(comp.caseField.noCacheLabel).toBeUndefined();
      expect(comp.caseField.label).toBeNull();
    });

    it('should handle undefined label gracefully', () => {
      comp.caseField = textField('TestField', '', undefined);
      comp.caseFields = [comp.caseField];

      placeholderService.resolvePlaceholders.and.returnValues(undefined, '', '');
      fixture.detectChanges();

      expect(comp.caseField.noCacheLabel).toBeUndefined();
    });

    it('should handle empty string label', () => {
      const label = '';
      comp.caseField = textField('TestField', '', label);
      comp.caseFields = [comp.caseField];

      placeholderService.resolvePlaceholders.and.returnValues('', '', '');
      fixture.detectChanges();

      expect(comp.caseField.noCacheLabel).toBeUndefined();
      expect(comp.caseField.label).toBe('');
    });

    it('should NOT process label with only [NOCACHE] tag when outside placeholder', () => {
      const label = '[NOCACHE]';
      comp.caseField = textField('TestField', '', label);
      comp.caseFields = [comp.caseField];

      placeholderService.resolvePlaceholders.and.returnValues('[NOCACHE]', '', '');
      fixture.detectChanges();

      // [NOCACHE] should not be processed when outside ${...}
      expect(comp.caseField.noCacheLabel).toBeUndefined();
      expect(comp.caseField.label).toBe('[NOCACHE]');
    });

    it('should NOT process multiple [NOCACHE] tags when outside placeholder pattern', () => {
      const label = '[NOCACHE]Text with [NOCACHE] multiple tags';
      comp.caseField = textField('TestField', '', label);
      comp.caseFields = [comp.caseField];

      placeholderService.resolvePlaceholders.and.returnValues('[NOCACHE]Text with [NOCACHE] multiple tags', '', '');
      fixture.detectChanges();

      // [NOCACHE] should not be processed when outside ${...}
      expect(comp.caseField.noCacheLabel).toBeUndefined();
      expect(comp.caseField.label).toBe('[NOCACHE]Text with [NOCACHE] multiple tags');
    });

    it('should NOT process [NOCACHE] when outside placeholder pattern even with ${} present', () => {
      const label = '[NOCACHE]Value is ${fieldValue}';
      comp.caseField = textField('TestField', '', label);
      comp.caseFields = [comp.caseField, textField('fieldValue', '123', '')];

      placeholderService.resolvePlaceholders.and.returnValues('[NOCACHE]Value is 123', '', '');
      fixture.detectChanges();

      // [NOCACHE] should not be processed when outside ${...}
      expect(comp.caseField.noCacheLabel).toBeUndefined();
      expect(comp.caseField.label).toBe('[NOCACHE]Value is 123');
    });

    it('should NOT create noCacheLabel when [NOCACHE] is outside placeholder', () => {
      const label = '[NOCACHE]Persistent label';
      comp.caseField = textField('TestField', '', label);
      comp.caseFields = [comp.caseField];

      placeholderService.resolvePlaceholders.and.returnValues('[NOCACHE]Persistent label', '', '');
      fixture.detectChanges();

      // [NOCACHE] should not be processed when outside ${...}
      expect(comp.caseField.noCacheLabel).toBeUndefined();
      expect(comp.caseField.label).toBe('[NOCACHE]Persistent label');

      // Simulate some changes
      comp.caseField.label = 'Changed label';
      fixture.detectChanges();

      // noCacheLabel should still be undefined
      expect(comp.caseField.noCacheLabel).toBeUndefined();
    });

    // New tests for [NOCACHE] inside ${...} patterns
    it('should extract [NOCACHE] tag when inside placeholder with field name', () => {
      const label = 'Value is ${[NOCACHE]fieldValue}';
      comp.caseField = textField('TestField', '', label);
      comp.caseFields = [comp.caseField, textField('fieldValue', '123', '')];

      placeholderService.resolvePlaceholders.and.returnValues('Value is 123', '', '');
      fixture.detectChanges();

      expect(comp.caseField.noCacheLabel).toBe('Value is ${fieldValue}');
      expect(comp.caseField.label).toBe('Value is 123');
    });

    it('should process [NOCACHE] at start of placeholder with additional text', () => {
      const label = 'Result: ${[NOCACHE]calculatedValue}';
      comp.caseField = textField('TestField', '', label);
      comp.caseFields = [comp.caseField, textField('calculatedValue', '42', '')];

      placeholderService.resolvePlaceholders.and.returnValues('Result: 42', '', '');
      fixture.detectChanges();

      expect(comp.caseField.noCacheLabel).toBe('Result: ${calculatedValue}');
      expect(comp.caseField.label).toBe('Result: 42');
    });

    it('should process [NOCACHE] in middle of placeholder content', () => {
      const label = 'Data: ${prefix[NOCACHE]fieldName}';
      comp.caseField = textField('TestField', '', label);
      comp.caseFields = [comp.caseField, textField('prefixfieldName', 'value123', '')];

      placeholderService.resolvePlaceholders.and.returnValues('Data: value123', '', '');
      fixture.detectChanges();

      expect(comp.caseField.noCacheLabel).toBe('Data: ${prefixfieldName}');
      expect(comp.caseField.label).toBe('Data: value123');
    });

    it('should process [NOCACHE] at end of placeholder content', () => {
      const label = 'Info: ${fieldName[NOCACHE]}';
      comp.caseField = textField('TestField', '', label);
      comp.caseFields = [comp.caseField, textField('fieldName', 'info', '')];

      placeholderService.resolvePlaceholders.and.returnValues('Info: info', '', '');
      fixture.detectChanges();

      expect(comp.caseField.noCacheLabel).toBe('Info: ${fieldName}');
      expect(comp.caseField.label).toBe('Info: info');
    });

    it('should process multiple placeholders with [NOCACHE] in each', () => {
      const label = '${[NOCACHE]field1} and ${[NOCACHE]field2}';
      comp.caseField = textField('TestField', '', label);
      comp.caseFields = [
        comp.caseField,
        textField('field1', 'value1', ''),
        textField('field2', 'value2', '')
      ];

      placeholderService.resolvePlaceholders.and.returnValues('value1 and value2', '', '');
      fixture.detectChanges();

      expect(comp.caseField.noCacheLabel).toBe('${field1} and ${field2}');
      expect(comp.caseField.label).toBe('value1 and value2');
    });

    it('should NOT process [NOCACHE] in placeholder with only [NOCACHE] tag', () => {
      const label = 'Value: ${[NOCACHE]}';
      comp.caseField = textField('TestField', '', label);
      comp.caseFields = [comp.caseField];

      placeholderService.resolvePlaceholders.and.returnValues('Value: ${[NOCACHE]}', '', '');
      fixture.detectChanges();

      // [NOCACHE] with no other text should not be processed (no field name)
      expect(comp.caseField.noCacheLabel).toBeUndefined();
      expect(comp.caseField.label).toBe('Value: ${[NOCACHE]}');
    });

    it('should process [NOCACHE] with complex placeholder expression', () => {
      const label = 'Amount: ${[NOCACHE]formattedCalculatedDailyRentChargeAmount}';
      comp.caseField = textField('TestField', '', label);
      comp.caseFields = [
        comp.caseField,
        textField('formattedCalculatedDailyRentChargeAmount', '£9.86', '')
      ];

      placeholderService.resolvePlaceholders.and.returnValues('Amount: £9.86', '', '');
      fixture.detectChanges();

      expect(comp.caseField.noCacheLabel).toBe('Amount: ${formattedCalculatedDailyRentChargeAmount}');
      expect(comp.caseField.label).toBe('Amount: £9.86');
    });

    it('should preserve noCacheLabel across directive lifecycle when set from placeholder', () => {
      const label = 'Value: ${[NOCACHE]dynamicField}';
      comp.caseField = textField('TestField', '', label);
      comp.caseFields = [comp.caseField, textField('dynamicField', 'initial', '')];

      placeholderService.resolvePlaceholders.and.returnValues('Value: initial', '', '');
      fixture.detectChanges();

      const noCacheLabelValue = comp.caseField.noCacheLabel;
      expect(noCacheLabelValue).toBe('Value: ${dynamicField}');
      expect(comp.caseField.label).toBe('Value: initial');

      // Verify noCacheLabel is preserved even after substitution
      expect(comp.caseField.noCacheLabel).toBe(noCacheLabelValue);
    });

    it('should handle mixed scenario - [NOCACHE] inside and outside placeholders', () => {
      const label = '[NOCACHE] prefix ${[NOCACHE]field1} middle ${field2} suffix';
      comp.caseField = textField('TestField', '', label);
      comp.caseFields = [
        comp.caseField,
        textField('field1', 'A', ''),
        textField('field2', 'B', '')
      ];

      placeholderService.resolvePlaceholders.and.returnValues(
        '[NOCACHE] prefix A middle B suffix',
        '',
        ''
      );
      fixture.detectChanges();

      // Only the [NOCACHE] inside ${...} should be processed
      expect(comp.caseField.noCacheLabel).toBe('[NOCACHE] prefix ${field1} middle ${field2} suffix');
      expect(comp.caseField.label).toBe('[NOCACHE] prefix A middle B suffix');
    });
  });
});
