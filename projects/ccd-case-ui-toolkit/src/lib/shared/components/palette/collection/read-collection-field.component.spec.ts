import { Component, DebugElement, Input } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { MockComponent } from 'ng2-mock-component';
import { CaseField } from '../../../domain/definition/case-field.model';
import { FieldType } from '../../../domain/definition/field-type.model';
import { PaletteContext } from '../base-field/palette-context.enum';
import { ReadCollectionFieldComponent } from './read-collection-field.component';
import { BehaviorSubject, Subject } from 'rxjs';
import { RpxTranslationService } from 'rpx-xui-translation';
import { LabelSubstitutorDirective } from '../../../directives/substitutor/label-substitutor.directive';
import { PlaceholderService } from '../../../directives/substitutor/services/placeholder.service';
import { ConditionalShowModule } from '../../../directives/conditional-show/conditional-show.module';
import { newCaseField, textFieldType } from '../../../fixture';
import { CcdCollectionTableCaseFieldsFilterPipe } from '../../../pipes/complex/ccd-collection-table-value-case-fields.pipe';
import { ReadFieldsFilterPipe } from '../../../pipes/complex/ccd-read-fields-filter.pipe';
import { FieldsFilterPipe } from '../../../pipes/complex/fields-filter.pipe';
import { FieldsUtils } from '../../../services/fields/fields.utils';
import { FormatTranslatorService } from '../../../services/case-fields/format-translator.service';
import { MockRpxTranslatePipe } from '../../../test/mock-rpx-translate.pipe';
import { FieldReadComponent } from '../base-field/field-read.component';
import { FieldReadLabelComponent } from '../base-field/field-read-label.component';
import { ReadComplexFieldCollectionTableComponent } from '../complex/read-complex-field-collection-table.component';
import { ReadComplexFieldTableComponent } from '../complex/read-complex-field-table.component';
import { PaletteService } from '../palette.service';
import { PaletteUtilsModule } from '../utils/utils.module';

@Component({
  template: `
    <div ccdLabelSubstitutor [caseField]="caseField" [contextFields]="caseFields" [formGroup]="formGroup">
      <ccd-read-collection-field [caseField]="caseField" [caseFields]="caseFields" [topLevelFormGroup]="formGroup">
      </ccd-read-collection-field>
    </div>`,
  standalone: false
})
class CollectionTranslationTestHostComponent {
  public caseField: CaseField;
  public caseFields: CaseField[];
  public formGroup = new FormGroup({ personName: new FormControl('PRIVATE_NAME') });
  public rootForm = new FormGroup({ data: this.formGroup });
}

@Component({
  template: '{{ caseField.value }}',
  standalone: false
})
class CollectionValueTestComponent {
  @Input() public caseField: CaseField;
}

const TRANSLATION_STATES = [
  { isTranslated: false, labelRequiresInterpolation: false },
  { isTranslated: true, labelRequiresInterpolation: false },
  { isTranslated: false, labelRequiresInterpolation: true },
  { isTranslated: true, labelRequiresInterpolation: true }
];

describe('ReadCollectionFieldComponent delayed translated titles', () => {
  [true, false].forEach(useCollectionTable => {
    it(`should update real dynamic titles without recreating the renderer (#TABLE=${useCollectionTable})`, async () => {
      const englishTemplate = 'Contacts for ${personName}';
      const welshTemplate = 'Cysylltiadau ar gyfer ${personName}';
      const language$ = new BehaviorSubject('en');
      const translation$ = new Subject<string>();
      const translationService = {
        language: 'en',
        language$: language$.asObservable(),
        getTranslation$: jasmine.createSpy('getTranslation$').and.returnValue(translation$.asObservable())
      };
      const paletteService = {
        getFieldComponentClass: (caseField: CaseField) => {
          if (caseField.field_type.type === 'Complex') {
            return caseField.display_context_parameter?.startsWith('#TABLE(')
              ? ReadComplexFieldCollectionTableComponent : ReadComplexFieldTableComponent;
          }
          return CollectionValueTestComponent;
        }
      };
      const caseLinkMock = MockComponent({ selector: 'ccd-read-case-link-field', inputs: ['caseField', 'context'] });
      TestBed.configureTestingModule({
        imports: [PaletteUtilsModule, ConditionalShowModule, caseLinkMock],
        declarations: [
          CollectionTranslationTestHostComponent,
          CollectionValueTestComponent,
          ReadCollectionFieldComponent,
          FieldReadComponent,
          FieldReadLabelComponent,
          ReadComplexFieldCollectionTableComponent,
          ReadComplexFieldTableComponent,
          LabelSubstitutorDirective,
          FieldsFilterPipe,
          ReadFieldsFilterPipe,
          CcdCollectionTableCaseFieldsFilterPipe,
          MockRpxTranslatePipe
        ],
        providers: [
          FieldsUtils,
          FormatTranslatorService,
          PlaceholderService,
          { provide: PaletteService, useValue: paletteService },
          { provide: RpxTranslationService, useValue: translationService }
        ]
      });
      const translateSpy = spyOn(MockRpxTranslatePipe.prototype, 'transform').and.callFake((text: string) => text);
      const fixture = TestBed.createComponent(CollectionTranslationTestHostComponent);
      const comp = fixture.componentInstance;
      const complexType: FieldType = {
        id: 'Contact', type: 'Complex', complex_fields: [
          newCaseField('name', 'Name', null, textFieldType(), 'READONLY').build(),
          newCaseField('details', 'Details', null, textFieldType(), 'READONLY').build()
        ]
      };
      comp.caseField = newCaseField('contacts', englishTemplate, null, {
        id: 'Collection', type: 'Collection', collection_field_type: complexType
      }, 'READONLY').withValue([
        { id: '1', value: { name: 'Zed', details: 'First details' } },
        { id: '2', value: { name: 'Amy', details: 'Second details' } }
      ]).build();
      if (useCollectionTable) {
        comp.caseField.display_context_parameter = '#TABLE(name)';
      }
      comp.caseFields = [comp.caseField];
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const rendererType = useCollectionTable ? ReadComplexFieldCollectionTableComponent : ReadComplexFieldTableComponent;
      const renderers = fixture.debugElement.queryAll(By.directive(rendererType)).map(element => element.componentInstance);
      const titles = () => fixture.debugElement.queryAll(By.css('dl.complex-panel-title > dt'))
        .map(element => element.nativeElement.textContent.trim());
      expect(titles()).toEqual(useCollectionTable
        ? ['Contacts for PRIVATE_NAME'] : ['Contacts for PRIVATE_NAME 1', 'Contacts for PRIVATE_NAME 2']);

      const table = useCollectionTable ? renderers[0] as ReadComplexFieldCollectionTableComponent : undefined;
      if (table) {
        table.sortRowsByColumns('name');
        table.isHidden[0] = false;
        fixture.detectChanges();
      }
      const sortedRows = table?.rows;
      const sortOrder = table?.columnsHorizontalLabel.name.sortOrder;

      translationService.language = 'cy';
      language$.next('cy');
      fixture.detectChanges();
      translation$.next(welshTemplate);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(titles()).toEqual(useCollectionTable
        ? ['Cysylltiadau ar gyfer PRIVATE_NAME']
        : ['Cysylltiadau ar gyfer PRIVATE_NAME 1', 'Cysylltiadau ar gyfer PRIVATE_NAME 2']);
      const updatedRenderers = fixture.debugElement.queryAll(By.directive(rendererType)).map(element => element.componentInstance);
      expect(updatedRenderers.length).toBe(renderers.length);
      updatedRenderers.forEach((renderer, index) => {
        expect(renderer).toBe(renderers[index]);
        expect(renderer.caseField.labelRequiresInterpolation).toBe(true);
        expect(renderer.caseField.isTranslated).toBe(true);
      });
      if (table) {
        expect(table.rows).toBe(sortedRows);
        expect(table.rows.map(row => row.name)).toEqual(['Amy', 'Zed']);
        expect(table.isHidden[0]).toBe(false);
        expect(table.columnsHorizontalLabel.name.sortOrder).toBe(sortOrder);
      }
      expect(translateSpy.calls.allArgs().some(([phrase]) => phrase?.includes('PRIVATE_NAME'))).toBe(false);
      expect(translationService.getTranslation$).toHaveBeenCalledOnceWith(englishTemplate);
      fixture.destroy();
    });
  });
});

describe('ReadCollectionFieldComponent', () => {
  const $CHILD_FIELDS = By.css('table>tbody>tr>td>ccd-field-read');

  const NESTED_FIELD_TYPE: FieldType = {
    id: 'Text',
    type: 'Text'
  };
  const FIELD_TYPE: FieldType = {
    id: 'Collection',
    type: 'Collection',
    collection_field_type: NESTED_FIELD_TYPE
  };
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
  const CASE_FIELD: CaseField = ({
    id: 'x',
    label: 'X',
    field_type: FIELD_TYPE,
    display_context: 'OPTIONAL',
    value: VALUES,
    hidden: false
  }) as CaseField;
  const fieldReadComponentMock = MockComponent({
    selector: 'ccd-field-read',
    inputs: ['caseField', 'caseFields', 'context', 'formGroup', 'topLevelFormGroup', 'idPrefix']
  });

  let fixture: ComponentFixture<ReadCollectionFieldComponent>;
  let component: ReadCollectionFieldComponent;
  let de: DebugElement;

  beforeEach(waitForAsync(() => {
    TestBed
      .configureTestingModule({
        imports: [fieldReadComponentMock],
        declarations: [
          ReadCollectionFieldComponent
        ],
        providers: []
      })
      .compileComponents();

    fixture = TestBed.createComponent(ReadCollectionFieldComponent);
    component = fixture.componentInstance;

    component.caseField = { ...CASE_FIELD, value: VALUES.slice() } as CaseField;
    component.context = PaletteContext.CHECK_YOUR_ANSWER;

    de = fixture.debugElement;
    fixture.detectChanges();
  }));

  it('render values as a table with one row and one cell per value', () => {
    component.caseField.value = VALUES;
    fixture.detectChanges();

    const cells = de.queryAll($CHILD_FIELDS);

    for (let i = 0; i < VALUES.length; i++) {
      const field = cells[i].componentInstance;

      expect(field.caseField).toEqual({
        id: `${i}`,
        label: `X ${i + 1}`,
        field_type: {
          id: 'Text',
          type: 'Text'
        },
        value: VALUES[i].value,
        hidden: false,
        parent: component.caseField,
        isTranslated: component.caseField.isTranslated,
        labelRequiresInterpolation: component.caseField.labelRequiresInterpolation
      });
    }
  });

  TRANSLATION_STATES.forEach(state => {
    it(`should copy numbered-label flags isTranslated=${state.isTranslated}, labelRequiresInterpolation=${state.labelRequiresInterpolation}`, () => {
      component.caseField = Object.assign(new CaseField(), component.caseField, state, {
        label: 'Contact PRIVATE_NAME'
      });
      fixture.detectChanges();

      const fields = de.queryAll($CHILD_FIELDS);
      expect(fields.length).toBe(VALUES.length);
      fields.forEach((element, index) => {
        const field = element.componentInstance.caseField;
        expect(field).not.toBe(component.caseField);
        expect(field.label).toBe(`Contact PRIVATE_NAME ${index + 1}`);
        expect(field.isTranslated).toBe(state.isTranslated);
        expect(field.labelRequiresInterpolation).toBe(state.labelRequiresInterpolation);
        expect(field.value).toBe(VALUES[index].value);
        expect(field.parent).toBe(component.caseField);
      });
      expect(component.caseField.label).toBe('Contact PRIVATE_NAME');
    });
  });

  it('should NOT render anything when value is undefined', () => {
    component.caseField.value = undefined;
    fixture.detectChanges();

    expect(de.children.length).toBe(0);
  });

  it('should NOT render anything when value is null', () => {
    component.caseField.value = null;
    fixture.detectChanges();

    expect(de.children.length).toBe(0);
  });

  it('should NOT render anything when value is empty array', () => {
    component.caseField.value = [];
    fixture.detectChanges();

    expect(de.children.length).toBe(0);
  });

  it('render values as a table with one row and one cell per value', () => {
    component.caseField.value = VALUES;
    fixture.detectChanges();

    const cells = de.queryAll($CHILD_FIELDS);

    for (let i = 0; i < VALUES.length; i++) {
      const field = cells[i].componentInstance;
      expect(field.context).toEqual(PaletteContext.CHECK_YOUR_ANSWER);
    }
  });
});

describe('ReadCollectionFieldComponent with display_context_parameter', () => {
  const $CHILD_FIELDS = By.css('table>tbody>tr>td>ccd-field-read');

  const NESTED_FIELD_TYPE: FieldType = {
    id: 'Text',
    type: 'Text'
  };
  const FIELD_TYPE: FieldType = {
    id: 'Collection',
    type: 'Collection',
    collection_field_type: NESTED_FIELD_TYPE
  };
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

  const CASE_FIELD_WITH_DISPLAY_CONTEXT: CaseField = ({
    id: 'x',
    label: 'X',
    field_type: FIELD_TYPE,
    display_context: 'OPTIONAL',
    display_context_parameter: '#TABLE(Title,FIRSTNAME)',
    value: VALUES
  }) as CaseField;
  const fieldReadComponentMock = MockComponent({
    selector: 'ccd-field-read',
    inputs: ['caseField', 'caseFields', 'context', 'formGroup', 'topLevelFormGroup', 'idPrefix']
  });

  let fixture: ComponentFixture<ReadCollectionFieldComponent>;
  let component: ReadCollectionFieldComponent;
  let de: DebugElement;

  beforeEach(waitForAsync(() => {
    TestBed
      .configureTestingModule({
        imports: [fieldReadComponentMock],
        declarations: [
          ReadCollectionFieldComponent
        ],
        providers: []
      })
      .compileComponents();

    fixture = TestBed.createComponent(ReadCollectionFieldComponent);
    component = fixture.componentInstance;

    component.caseField = { ...CASE_FIELD_WITH_DISPLAY_CONTEXT, value: VALUES.slice() } as CaseField;
    component.context = PaletteContext.CHECK_YOUR_ANSWER;

    de = fixture.debugElement;
    fixture.detectChanges();
  }));

  it('render as a table with one row and one cell to be passed down the chain', () => {
    component.caseField.value = VALUES;
    fixture.detectChanges();
    const cell = de.queryAll($CHILD_FIELDS);
    expect(cell[0].name).toEqual('ccd-field-read');
  });

  TRANSLATION_STATES.forEach(state => {
    it(`should copy table-label flags isTranslated=${state.isTranslated}, labelRequiresInterpolation=${state.labelRequiresInterpolation}`, () => {
      component.caseField = Object.assign(new CaseField(), component.caseField, state, {
        label: 'Contact PRIVATE_NAME'
      });
      fixture.detectChanges();

      const fields = de.queryAll($CHILD_FIELDS);
      expect(fields.length).toBe(1);
      const field = fields[0].componentInstance.caseField;
      expect(field).not.toBe(component.caseField);
      expect(field.label).toBe('Contact PRIVATE_NAME');
      expect(field.isTranslated).toBe(state.isTranslated);
      expect(field.labelRequiresInterpolation).toBe(state.labelRequiresInterpolation);
      expect(field.value).toBe(component.caseField.value);
      expect(field.parent).toBe(component.caseField);
      expect(field.display_context_parameter).toBe(component.caseField.display_context_parameter);
      expect(component.caseField.label).toBe('Contact PRIVATE_NAME');
    });
  });
});
