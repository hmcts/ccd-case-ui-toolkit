import { Component, CUSTOM_ELEMENTS_SCHEMA, DebugElement } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick, waitForAsync } from '@angular/core/testing';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, of, Subject, throwError } from 'rxjs';
import { ConditionalShowModule } from '../../directives';
import { CaseType } from '../../domain/definition/case-type.model';
import { FieldTypeEnum } from '../../domain/definition/field-type-enum.model';
import { Jurisdiction } from '../../domain/definition/jurisdiction.model';
import { WorkbasketInputModel } from '../../domain/workbasket/workbasket-input.model';
import { AlertService } from '../../services/alert/alert.service';
import { HttpService } from '../../services/http/http.service';
import { JurisdictionService } from '../../services/jurisdiction/jurisdiction.service';
import { OrderService } from '../../services/order/order.service';
import { WindowService } from '../../services/window/window.service';
import { WorkbasketInputFilterService } from '../../services/workbasket/workbasket-input-filter.service';
import { MockRpxTranslatePipe } from '../../test/mock-rpx-translate.pipe';
import { AbstractFieldWriteComponent } from '../palette/base-field/abstract-field-write.component';
import { DatePickerRangeComponent } from '../palette/datetime-picker-range/date-picker-range.component';
import { WorkbasketFiltersComponent } from './workbasket-filters.component';
import { CaseStateMultiSelectComponent } from './case-state-multi-select/case-state-multi-select.component';

import createSpyObj = jasmine.createSpyObj;

@Component({
  selector: 'ccd-field-write',
  template: `{{value}}`,
  standalone: false
})
class FieldWriteComponent extends AbstractFieldWriteComponent {
}

const JURISDICTION_1: Jurisdiction = {
  id: 'J1',
  name: 'Jurisdiction 1',
  description: '',
  caseTypes: []
};

const CASE_TYPES_1: CaseType[] = [
  {
    id: 'CT0',
    name: 'Case type 0',
    description: '',
    states: [
      {
        id: 'S01',
        name: 'State 01',
        description: ''
      },
      {
        id: 'S02',
        name: 'State 02',
        description: ''
      }
    ],
    events: [],
    case_fields: [],
    jurisdiction: null
  }
];

const JURISDICTION_2: Jurisdiction = {
  id: 'J2',
  name: 'Jurisdiction 2',
  description: '',
  caseTypes: []
};

const CASE_TYPES_2: CaseType[] = [
  {
    id: 'CT1',
    name: 'Case type 1',
    description: '',
    states: [],
    events: [],
    case_fields: [],
    jurisdiction: null
  },
  {
    id: 'CT2',
    name: 'Case type 2',
    description: '',
    states: [
      {
        id: 'S1',
        name: 'State 1',
        description: ''
      },
      {
        id: 'S2',
        name: 'State 2',
        description: ''
      }
    ],
    events: [],
    case_fields: [],
    jurisdiction: null
  },
  {
    id: 'CT3',
    name: 'Case type 3',
    description: '',
    states: [],
    events: [],
    case_fields: [],
    jurisdiction: null
  }
];

const JURISDICTION_3: Jurisdiction = {
  id: 'J3',
  name: 'Jurisdiction 3',
  description: 'Jurisdiction 3 with case types',
  caseTypes: CASE_TYPES_1
};

const DEFAULT_CASE_TYPE = CASE_TYPES_2[1];
const DEFAULT_CASE_STATE = DEFAULT_CASE_TYPE.states[1];

const CRUD_FILTERED_CASE_TYPES: CaseType[] = [
  {
    id: 'CT1',
    name: 'Case type 1',
    description: '',
    states: [{
      id: 'S1',
      name: 'State 1',
      description: ''
    }],
    events: [],
    case_fields: [],
    jurisdiction: null
  },
  {
    id: 'CT3',
    name: 'Case type 3',
    description: '',
    states: [{
      id: 'S1',
      name: 'State 1',
      description: ''
    }],
    events: [],
    case_fields: [],
    jurisdiction: null
  }
];
const EMPTY_CASE_TYPES: CaseType[] = [];
const CASE_TYPE_WITH_EMPTY_STATES: CaseType[] = [{
  id: 'CT3',
  name: 'Case type 3',
  description: '',
  states: [],
  events: [],
  case_fields: [],
  jurisdiction: null
}];

const createWorkbasketInputs = () => {
  return [
    createWBInput('Label 1', 1, 'PersonFirstName', 'Text', 'Text', '', 'Mohammed', false),
    createWBInput('Label 2', 2, 'PersonLastName', 'Text', 'Text', '', 'Khatri', true),
    createWBInput('Label 3', 3, 'PersonAddress', 'Text', 'Text', 'Country', '', false)
  ];
};

const TEST_WORKBASKET_INPUTS: WorkbasketInputModel[] = createWorkbasketInputs();

const METADATA_FIELDS = ['PersonLastName'];

const $APPLY_BUTTON = By.css('button');

let fixture: ComponentFixture<WorkbasketFiltersComponent>;
let component: WorkbasketFiltersComponent;
let de: DebugElement;

let workbasketHandler;
let router: any;
let activatedRoute: any;
let httpService: HttpService;
let jurisdictionService: JurisdictionService;
let workbasketInputFilterService: any;
let orderService: any;
let alertService: AlertService;
let windowService;
const TEST_FORM_GROUP = new FormGroup({});

describe('Clear local storage for workbasket filters', () => {
  let windowMockService: WindowService;
  beforeEach(waitForAsync(() => {
    workbasketHandler = createSpyObj('workbasketHandler', ['applyFilters']);
    router = createSpyObj<Router>('router', ['navigate']);
    router.navigate.and.returnValue(Promise.resolve('someResult'));
    alertService = createSpyObj<AlertService>('alertService', ['isPreserveAlerts', 'setPreserveAlerts']);
    orderService = createSpyObj('orderService', ['sortAsc']);
    workbasketInputFilterService = createSpyObj<WorkbasketInputFilterService>('workbasketInputFilterService', ['getWorkbasketInputs']);
    workbasketInputFilterService.getWorkbasketInputs.and.returnValue(createObservableFrom(TEST_WORKBASKET_INPUTS));
    httpService = createSpyObj<HttpService>('httpService', ['get', 'post']);
    jurisdictionService = new JurisdictionService(httpService);
    windowMockService = createSpyObj<WindowService>('windowService', ['clearSessionStorage', 'locationAssign',
      'getLocalStorage', 'removeLocalStorage', 'setLocalStorage']);
    resetCaseTypes(JURISDICTION_2, CASE_TYPES_2);
    activatedRoute = {
      queryParams: of({}),
      snapshot: {
        queryParams: {}
      }
    };

    TestBed
      .configureTestingModule({
        imports: [
          FormsModule,
          ReactiveFormsModule,
          ConditionalShowModule
        ],
        declarations: [
          CaseStateMultiSelectComponent,
          WorkbasketFiltersComponent,
          FieldWriteComponent,
          MockRpxTranslatePipe
        ],
        providers: [
          { provide: Router, useValue: router },
          { provide: ActivatedRoute, useValue: activatedRoute },
          { provide: OrderService, useValue: orderService },
          { provide: WorkbasketInputFilterService, useValue: workbasketInputFilterService },
          { provide: JurisdictionService, useValue: jurisdictionService },
          { provide: AlertService, useValue: alertService },
          { provide: WindowService, useValue: windowMockService }
        ],
        schemas: [CUSTOM_ELEMENTS_SCHEMA]
      })
      .compileComponents()
      .then(() => {
        fixture = TestBed.createComponent(WorkbasketFiltersComponent);
        component = fixture.componentInstance;

        component.jurisdictions = [
          JURISDICTION_1,
          JURISDICTION_2
        ];
        component.formGroup = TEST_FORM_GROUP;
        component.defaults = {
          jurisdiction_id: JURISDICTION_2.id,
          case_type_id: DEFAULT_CASE_TYPE.id,
          state_id: DEFAULT_CASE_STATE.id
        };
        component.onApply.subscribe(workbasketHandler.applyFilters);

        de = fixture.debugElement;
        fixture.detectChanges();
      });
  }));

  it('should be setup', () => {
    expect(fixture).toBeTruthy();
  });
});

describe('with defaults', () => {
  beforeEach(waitForAsync(() => {
    workbasketHandler = createSpyObj('workbasketHandler', ['applyFilters']);
    router = createSpyObj<Router>('router', ['navigate']);
    router.navigate.and.returnValue(Promise.resolve('someResult'));
    alertService = createSpyObj<AlertService>('alertService', ['isPreserveAlerts', 'setPreserveAlerts']);
    orderService = createSpyObj('orderService', ['sortAsc']);
    workbasketInputFilterService = createSpyObj<WorkbasketInputFilterService>('workbasketInputFilterService', ['getWorkbasketInputs']);
    workbasketInputFilterService.getWorkbasketInputs.and.returnValue(createObservableFrom(TEST_WORKBASKET_INPUTS));
    jurisdictionService = new JurisdictionService(httpService);
    windowService = createSpyObj('windowService', ['setLocalStorage', 'getLocalStorage', 'removeLocalStorage']);
    windowService.getLocalStorage.and.returnValue('{}');
    resetCaseTypes(JURISDICTION_2, CASE_TYPES_2);
    activatedRoute = {
      queryParams: of({}),
      snapshot: {
        queryParams: {}
      }
    };

    TestBed
      .configureTestingModule({
        imports: [
          FormsModule,
          ReactiveFormsModule,
          ConditionalShowModule
        ],
        declarations: [
          CaseStateMultiSelectComponent,
          WorkbasketFiltersComponent,
          FieldWriteComponent,
          MockRpxTranslatePipe
        ],
        providers: [
          { provide: Router, useValue: router },
          { provide: ActivatedRoute, useValue: activatedRoute },
          { provide: OrderService, useValue: orderService },
          { provide: WorkbasketInputFilterService, useValue: workbasketInputFilterService },
          { provide: JurisdictionService, useValue: jurisdictionService },
          { provide: AlertService, useValue: alertService },
          { provide: WindowService, useValue: windowService },
        ],
        schemas: [CUSTOM_ELEMENTS_SCHEMA]
      })
      .compileComponents();

    fixture = TestBed.createComponent(WorkbasketFiltersComponent);
    component = fixture.componentInstance;

    component.jurisdictions = [
      JURISDICTION_1,
      JURISDICTION_2
    ];
    component.formGroup = TEST_FORM_GROUP;
    component.defaults = {
      jurisdiction_id: JURISDICTION_2.id,
      case_type_id: DEFAULT_CASE_TYPE.id,
      state_id: DEFAULT_CASE_STATE.id
    };
    component.onApply.subscribe(workbasketHandler.applyFilters);

    de = fixture.debugElement;
    fixture.detectChanges();
  }));

  afterAll(() => {
    TestBed.resetTestingModule();
  });

  it('should disable the button', () => {
    component.selected.jurisdiction = JURISDICTION_2;
    component.selected.caseType = null;
    component.selected.caseState = [];

    fixture.detectChanges();
    const button = de.query($APPLY_BUTTON);
    expect(button.nativeElement.disabled).toBeTruthy();
  });

  it('should have an Apply button disabled when case type is not set', () => {
    component.selected.jurisdiction = JURISDICTION_2;
    component.selected.caseType = null;
    component.selected.caseState = [];
    fixture.detectChanges();

    const button = de.query($APPLY_BUTTON);
    expect(button.nativeElement.disabled).toBeTruthy();
  });

  it('should initialise jurisdiction selector with given jurisdictions', () => {
    const selector = de.query(By.css('#wb-jurisdiction'));

    expect(selector.children.length).toEqual(2);

    const juris1 = selector.children[0];
    expect(juris1.nativeElement.textContent).toEqual(JURISDICTION_1.name);

    const juris2 = selector.children[1];
    expect(juris2.nativeElement.textContent).toEqual(JURISDICTION_2.name);
  });

  it('should initially select jurisdiction based on defaults', () => {
    const selector = de.query(By.css('#wb-jurisdiction'));

    expect(selector.nativeElement.selectedIndex).toEqual(1);
    expect(component.selected.jurisdiction).toBe(JURISDICTION_2);
  });

  it('should update selected jurisdiction', waitForAsync(() => {
    component.selected.jurisdiction = JURISDICTION_1;
    fixture.detectChanges();

    fixture
      .whenStable()
      .then(() => {
        const selector = de.query(By.css('#wb-jurisdiction'));
        expect(selector.nativeElement.selectedIndex).toEqual(0);
        expect(component.selected.jurisdiction).toBe(JURISDICTION_1);
      });
  }));

  it('should initialise case type selector with types from selected jurisdiction', () => {
    const selector = de.query(By.css('#wb-case-type'));

    expect(selector.children.length).toEqual(3);

    const ct1 = selector.children[0];
    expect(ct1.nativeElement.textContent).toEqual(CASE_TYPES_2[0].name);

    const ct2 = selector.children[1];
    expect(ct2.nativeElement.textContent).toEqual(DEFAULT_CASE_TYPE.name);

    const ct3 = selector.children[2];
    expect(ct3.nativeElement.textContent).toEqual(CASE_TYPES_2[2].name);
  });

  it('should initially select case type based on default', () => {
    const selector = de.query(By.css('#wb-case-type'));

    expect(selector.nativeElement.selectedIndex).toEqual(1);
    expect(component.selected.caseType).toBe(DEFAULT_CASE_TYPE);
  });

  it('should update selected case type', waitForAsync(() => {
    component.selected.caseType = CASE_TYPES_2[2];
    fixture.detectChanges();

    fixture.whenStable().then(() => {
      const selector = de.query(By.css('#wb-case-type'));
      expect(selector.nativeElement.selectedIndex).toEqual(2);
      expect(component.selected.caseType).toBe(CASE_TYPES_2[2]);
    });
  }));

  it('should initialise case state selector with states from selected case type', () => {
    const selector = de.query(By.css('#wb-case-state'));

    expect(component.selectedCaseTypeStates.length).toEqual(2);
    expect(selector.nativeElement.textContent).toContain(DEFAULT_CASE_STATE.name);
    expect(orderService.sortAsc).toHaveBeenCalled();
  });

  it('should initially select case state based on default', () => {
    const selector = de.query(By.css('#wb-case-state'));

    expect(selector.nativeElement.textContent).toContain(DEFAULT_CASE_STATE.name);
    expect(component.selected.caseState).toEqual([DEFAULT_CASE_TYPE.states[1]]);
    expect(orderService.sortAsc).toHaveBeenCalled();
  });

  it('should update selected case state', waitForAsync(() => {
    component.selected.caseState = [DEFAULT_CASE_TYPE.states[0]];
    fixture.detectChanges();

    fixture
      .whenStable()
      .then(() => {
        const selector = de.query(By.css('#wb-case-state'));
        expect(selector.nativeElement.textContent).toContain(DEFAULT_CASE_TYPE.states[0].name);
        expect(component.selected.caseState).toEqual([DEFAULT_CASE_TYPE.states[0]]);
      });
  }));

  it('should submit filters when defaults could be selected, preserving the alerts', () => {
    expect(workbasketHandler.applyFilters).toHaveBeenCalledWith({
      selected: {
        jurisdiction: JURISDICTION_2,
        caseType: DEFAULT_CASE_TYPE,
        caseState: [DEFAULT_CASE_STATE],
        init: false,
        page: 1,
        formGroup: null,
        metadataFields: METADATA_FIELDS,
        textInputFields: jasmine.arrayContaining(['PersonFirstName', 'PersonLastName'])
      },
      queryParams: { jurisdiction: JURISDICTION_2.id, 'case-type': DEFAULT_CASE_TYPE.id, 'case-state': DEFAULT_CASE_STATE.id }
    });

    expect(workbasketHandler.applyFilters).toHaveBeenCalledTimes(1);

    expect(alertService.setPreserveAlerts).toHaveBeenCalledWith(true);
  });

  it('should submit filters when apply button is clicked, not preserving the alerts', waitForAsync(() => {
    workbasketHandler.applyFilters.calls.reset();

    const button = de.query(By.css('.workbasket-filters-apply'));
    button.nativeElement.click();

    fixture.detectChanges();

    fixture.whenStable().then(() => {
      expect(workbasketHandler.applyFilters).toHaveBeenCalledWith({
        selected: {
          jurisdiction: JURISDICTION_2,
          caseType: DEFAULT_CASE_TYPE,
          caseState: [DEFAULT_CASE_STATE],
          init: true,
          page: 1,
          formGroup: null,
          metadataFields: METADATA_FIELDS,
          textInputFields: jasmine.arrayContaining(['PersonFirstName', 'PersonLastName'])
        },
        queryParams: { jurisdiction: JURISDICTION_2.id, 'case-type': DEFAULT_CASE_TYPE.id, 'case-state': DEFAULT_CASE_STATE.id }
      });
      expect(workbasketHandler.applyFilters).toHaveBeenCalledTimes(1);
      expect(alertService.setPreserveAlerts).toHaveBeenCalledWith(false);
    });
  }));

  it('should reset searchFilters when Jurisdiction changes even when Apply button is disabled', () => {
    component.selected.jurisdiction = JURISDICTION_2;
    component.selected.caseType = null;
    component.selected.caseState = [];

    const formValue = {};
    windowService.getLocalStorage.and.returnValue(formValue);
    const button = de.query($APPLY_BUTTON);

    fixture.detectChanges();
    expect(button.nativeElement.disabled).toBeTruthy();

    component.selected.jurisdiction = JURISDICTION_1;
    fixture.detectChanges();

    component.onJurisdictionIdChange();

    fixture.detectChanges();
    expect(component.workbasketInputsReady).toBeFalsy();
  });

  it('should have form group details added when apply button is clicked', () => {
    component.selected.jurisdiction = JURISDICTION_2;
    component.apply(true);

    fixture.detectChanges();

    expect(workbasketHandler.applyFilters).toHaveBeenCalledWith({
      selected: component.selected,
      queryParams: { jurisdiction: JURISDICTION_2.id, 'case-type': DEFAULT_CASE_TYPE.id, 'case-state': DEFAULT_CASE_STATE.id }
    });
    expect(component.selected.formGroup).toEqual(null);
  });

  it('should have metadata fields added when apply button is clicked', () => {
    component.workbasketInputs = TEST_WORKBASKET_INPUTS;

    component.apply(true);

    expect(component.selected.metadataFields).toEqual(METADATA_FIELDS);
  });

  it('should include only Text workbasket input ids, including metadata and nested fields', () => {
    const inputs = [
      createWBInput('Text', 1, 'TextField', 'Text', 'Text', '', '', false),
      createWBInput('Metadata text', 2, 'MetadataTextField', 'Text', 'Text', '', '', true),
      createWBInput('Nested text', 3, 'NestedTextField', 'Text', 'Text', 'NestedPath', '', false),
      createWBInput('Dropdown', 4, 'DropdownField', 'FixedList', 'FixedList', '', '', false),
      createWBInput('Date', 5, 'DateField', 'Date', 'Date', '', '', false),
      createWBInput('Yes or no', 6, 'YesOrNoField', 'YesOrNo', 'YesOrNo', '', '', false)
    ];
    workbasketInputFilterService.getWorkbasketInputs.and.returnValue(of(inputs));
    component.selected.jurisdiction = JURISDICTION_2;
    component.selected.caseType = CASE_TYPES_2[1];

    component.onCaseTypeIdChange();
    component.apply(false);

    expect(component.selected.textInputFields).toEqual([
      'TextField',
      'MetadataTextField',
      'NestedTextField.NestedPath'
    ]);
  });

  it('should wait for workbasket definitions before applying initial filters', () => {
    const workbasketInputs = new Subject<WorkbasketInputModel[]>();
    workbasketInputFilterService.getWorkbasketInputs.and.returnValue(workbasketInputs);
    workbasketHandler.applyFilters.calls.reset();

    (component as any).initFilters(false);

    expect(workbasketHandler.applyFilters).not.toHaveBeenCalled();

    workbasketInputs.next([createWBInput('Text', 1, 'TextField', 'Text', 'Text', '', '', false)]);

    expect(workbasketHandler.applyFilters).toHaveBeenCalledTimes(1);
    expect(workbasketHandler.applyFilters.calls.mostRecent().args[0].selected.textInputFields).toEqual(['TextField']);
  });

  it('should restore saved filters and dates when initial apply waits for definitions', () => {
    const savedFilters = {
      dateFrom: '2026-11-01',
      dateTo: '2026-11-16',
      TextField: 'saved value'
    };
    const workbasketInputs = new Subject<WorkbasketInputModel[]>();
    workbasketInputFilterService.getWorkbasketInputs.and.returnValue(workbasketInputs);
    windowService.getLocalStorage.and.callFake((key: string) =>
      key === 'workbasket-filter-form-group-value' ? JSON.stringify(savedFilters) : '{}'
    );
    component.formGroup = new FormGroup({
      dateFrom: new FormControl(null),
      dateTo: new FormControl(null)
    });
    workbasketHandler.applyFilters.calls.reset();

    (component as any).initFilters(false);
    workbasketInputs.next([createWBInput('Text field', 1, 'TextField', 'Text', 'Text', '', '', false)]);
    workbasketInputs.complete();

    expect(workbasketHandler.applyFilters.calls.mostRecent().args[0].selected.formGroup).toEqual(savedFilters);
    expect(component.formGroup.value).toEqual(jasmine.objectContaining({
      dateFrom: savedFilters.dateFrom,
      dateTo: savedFilters.dateTo
    }));
    expect((component as any).storedDateRange).toEqual([savedFilters.dateFrom, savedFilters.dateTo]);
  });

  it('should preserve alerts when initial filters are applied after definitions load', () => {
    const workbasketInputs = new Subject<WorkbasketInputModel[]>();
    workbasketInputFilterService.getWorkbasketInputs.and.returnValue(workbasketInputs);
    workbasketHandler.applyFilters.calls.reset();
    component.initialised = false;

    (component as any).initFilters(false);
    component.initialised = true;
    workbasketInputs.next([createWBInput('Text field', 1, 'TextField', 'Text', 'Text', '', '', false)]);
    workbasketInputs.complete();

    expect(alertService.setPreserveAlerts).toHaveBeenCalledWith(true);
  });

  it('should ignore results from a superseded workbasket definition request', () => {
    const initialRequest = new Subject<WorkbasketInputModel[]>();
    const otherCaseTypeRequest = new Subject<WorkbasketInputModel[]>();
    workbasketInputFilterService.getWorkbasketInputs.and.returnValues(initialRequest, otherCaseTypeRequest);
    workbasketHandler.applyFilters.calls.reset();

    (component as any).initFilters(false);
    component.selected.caseType = CASE_TYPES_2[2];
    component.onCaseTypeIdChange(false);
    component.apply(true);

    expect(workbasketHandler.applyFilters).toHaveBeenCalledTimes(1);

    initialRequest.error(new Error('Response expired'));

    expect(component.workbasketInputsReady).toBeFalsy();
    expect(workbasketHandler.applyFilters).toHaveBeenCalledTimes(1);

    otherCaseTypeRequest.next([createWBInput('Current field', 1, 'CurrentField', 'Text', 'Text', '', '', false)]);
    otherCaseTypeRequest.complete();

    expect(component.workbasketInputs[0].field.id).toEqual('CurrentField');
    expect(workbasketHandler.applyFilters).toHaveBeenCalledTimes(1);
  });

  it('should ignore a stale result when the selected case type changes back to its original value', () => {
    const firstRequest = new Subject<WorkbasketInputModel[]>();
    const otherCaseTypeRequest = new Subject<WorkbasketInputModel[]>();
    const latestRequest = new Subject<WorkbasketInputModel[]>();
    workbasketInputFilterService.getWorkbasketInputs.and.returnValues(
      firstRequest,
      otherCaseTypeRequest,
      latestRequest
    );

    (component as any).initFilters(false);
    component.selected.caseType = CASE_TYPES_2[2];
    component.onCaseTypeIdChange(false);
    component.selected.caseType = DEFAULT_CASE_TYPE;
    component.onCaseTypeIdChange(false);

    firstRequest.next([createWBInput('Stale field', 1, 'StaleField', 'Text', 'Text', '', '', false)]);
    firstRequest.complete();

    expect(component.workbasketInputsReady).toBeFalsy();

    latestRequest.next([createWBInput('Latest field', 1, 'LatestField', 'Text', 'Text', '', '', false)]);
    latestRequest.complete();

    expect(component.workbasketInputsReady).toBeTruthy();
    expect(component.workbasketInputs[0].field.id).toEqual('LatestField');
  });

  it('should apply initial filters without a Text field list when definitions fail to load', () => {
    workbasketInputFilterService.getWorkbasketInputs.and.returnValue(throwError(() => new Error('Request failed')));
    workbasketHandler.applyFilters.calls.reset();

    (component as any).initFilters(false);

    expect(workbasketHandler.applyFilters).toHaveBeenCalledTimes(1);
    expect(workbasketHandler.applyFilters.calls.mostRecent().args[0].selected.textInputFields).toBeUndefined();
  });

  it('should ask the date range component to normalise its dates when applying filters', () => {
    component.datePickerRange = createSpyObj<DatePickerRangeComponent>('datePickerRange', ['normaliseDateRange']);
    component.formGroup = new FormGroup({
      dateFrom: new FormControl('2026-11-01'),
      dateTo: new FormControl('2026-11-16')
    });

    component.apply(true);

    expect(component.datePickerRange.normaliseDateRange).toHaveBeenCalled();
  });

  it('should emit date range validation errors to the parent component', () => {
    const error = { id: 'dateTo', message: DatePickerRangeComponent.DATE_RANGE_ERROR_MESSAGE };
    const validationErrorsSpy = spyOn(component.validationErrors, 'emit');

    component.onDateRangeValidationErrors([error]);

    expect(validationErrorsSpy).toHaveBeenCalledWith([error]);
  });

  it('should not store filters when the date range has validation errors', () => {
    component.datePickerRange = createSpyObj<DatePickerRangeComponent>('datePickerRange', ['normaliseDateRange']);
    component.datePickerRange.dateRangeErrors = [{
      id: 'dateTo',
      message: DatePickerRangeComponent.DATE_RANGE_ERROR_MESSAGE
    }];
    component.formGroup = new FormGroup({
      dateFrom: new FormControl('2026-11-16'),
      dateTo: new FormControl('2026-11-01')
    });
    windowService.setLocalStorage.calls.reset();
    workbasketHandler.applyFilters.calls.reset();

    component.apply(true);

    expect(windowService.setLocalStorage).not.toHaveBeenCalled();
    expect(workbasketHandler.applyFilters).toHaveBeenCalled();
  });

  it('should update search input when case type is reset', () => {
    component.selected.jurisdiction = JURISDICTION_2;
    component.selected.caseType = CASE_TYPES_2[1];
    component.selected.caseState = [CASE_TYPES_2[1].states[0]];
    workbasketInputFilterService.getWorkbasketInputs.and.returnValue(of([]));

    component.onCaseTypeIdChange();
    expect(workbasketInputFilterService.getWorkbasketInputs).toHaveBeenCalledWith(JURISDICTION_2.id, CASE_TYPES_2[1].id);
    expect(component.selected.caseState).toEqual([]);
  });

  it('should retain date controls when the case type changes', () => {
    component.formGroup = new FormGroup({
      dateFrom: new FormControl('2026-11-01'),
      dateTo: new FormControl('2026-11-16'),
      dynamicField: new FormControl('value')
    });
    component.selected.jurisdiction = JURISDICTION_2;
    component.selected.caseType = CASE_TYPES_2[1];

    component.onCaseTypeIdChange();

    expect(component.formGroup.get('dateFrom').value).toEqual('2026-11-01');
    expect(component.formGroup.get('dateTo').value).toEqual('2026-11-16');
    expect(component.formGroup.get('dynamicField')).toBeNull();
  });

  it('should clear stored dynamic filter values when case type changes', () => {
    component.selected.jurisdiction = JURISDICTION_2;
    component.selected.caseType = CASE_TYPES_2[1];

    component.onCaseTypeIdChange();

    expect(windowService.removeLocalStorage).toHaveBeenCalledWith('workbasket-filter-form-group-value');
  });

  it('should clear stored dynamic filter values when jurisdiction changes', () => {
    component.selected.jurisdiction = JURISDICTION_2;
    component.selected.caseState = [CASE_TYPES_2[1].states[0]];

    component.onJurisdictionIdChange();

    expect(windowService.removeLocalStorage).toHaveBeenCalledWith('workbasket-filter-form-group-value');
    expect(component.selected.caseState).toEqual([]);
  });

  it('should ignore error and reset input fields', () => {
    component.selected.jurisdiction = JURISDICTION_2;
    component.selected.caseType = CASE_TYPES_2[1];
    component.selected.caseState = [CASE_TYPES_2[1].states[0]];
    workbasketInputFilterService.getWorkbasketInputs.and.returnValue(throwError(new Error('Response expired')));

    component.onCaseTypeIdChange();
    expect(component.workbasketInputsReady).toBeFalsy();
    expect(component.workbasketInputs.length).toBe(0);
  });

  it('should order search inputs', () => {
    component.selected.jurisdiction = JURISDICTION_2;
    component.selected.caseType = CASE_TYPES_2[2];
    component.onCaseTypeIdChange();
    expect(orderService.sortAsc).toHaveBeenCalled();
  });

  it('should render an input for each defined search input', () => {
    component.selected.jurisdiction = JURISDICTION_2;
    component.selected.caseType = CASE_TYPES_2[1];
    component.selected.caseState = [CASE_TYPES_2[1].states[0]];

    component.onCaseTypeIdChange();
    fixture.detectChanges();

    const dynamicFilters = de.query(By.css('#dynamicFilters'));

    expect(dynamicFilters.children.length).toBe(TEST_WORKBASKET_INPUTS.length);
  });

  it('should render a valid search input field component', () => {
    component.selected.jurisdiction = JURISDICTION_2;
    component.selected.caseType = CASE_TYPES_2[1];
    component.selected.caseState = [CASE_TYPES_2[1].states[0]];

    const expectedInput = TEST_WORKBASKET_INPUTS[0];
    workbasketInputFilterService.getWorkbasketInputs.and.returnValue(of([expectedInput]));

    component.onCaseTypeIdChange();
    fixture.detectChanges();

    const dynamicFilters = de.query(By.css('#dynamicFilters'));

    const writeField = dynamicFilters.query(By.directive(FieldWriteComponent));

    const writeFieldInstance = writeField.componentInstance;

    expect(writeFieldInstance.caseField.id).toEqual(expectedInput.field.id);
    expect(writeFieldInstance.caseField.label).toEqual(expectedInput.field.label);
    expect(writeFieldInstance.formGroup).toBeTruthy();
  });

  it('should render a valid search input field component when path is defined', () => {
    component.selected.jurisdiction = JURISDICTION_2;
    component.selected.caseType = CASE_TYPES_2[1];
    component.selected.caseState = [CASE_TYPES_2[1].states[0]];

    const complexFieldSearchInput = TEST_WORKBASKET_INPUTS[2];
    workbasketInputFilterService.getWorkbasketInputs.and.returnValue(of([complexFieldSearchInput]));

    const expectedFieldId = complexFieldSearchInput.field.id;
    component.onCaseTypeIdChange();
    fixture.detectChanges();

    const dynamicFilters = de.query(By.css('#dynamicFilters'));
    const writeField = dynamicFilters.query(By.directive(FieldWriteComponent));
    const writeFieldInstance = writeField.componentInstance;

    expect(writeFieldInstance.caseField.id).toEqual(expectedFieldId);
    expect(writeFieldInstance.formGroup).toBeTruthy();
  });

  it('should submit filters when apply button is clicked', () => {
    const control = new FormControl('test');
    control.setValue('anything');
    const formControls = {
      name: control
    };
    const formGroup = new FormGroup(formControls);
    component.formGroup = formGroup;
    component.selected.jurisdiction = JURISDICTION_2;
    component.selected.caseType = CASE_TYPES_2[2];
    component.selected.caseState = [DEFAULT_CASE_STATE];

    workbasketHandler.applyFilters.calls.reset();

    const button = de.query(By.css('button'));
    button.nativeElement.click();

    fixture.detectChanges();

    fixture.whenStable().then(() => {
      const arg: any = workbasketHandler.applyFilters.calls.mostRecent().args[0].selected;
      expect(workbasketHandler.applyFilters).toHaveBeenCalledWith({
        selected: component.selected,
        queryParams: { jurisdiction: JURISDICTION_2.id, 'case-type': CASE_TYPES_2[2].id, 'case-state': DEFAULT_CASE_STATE.id }
      });
      expect(arg['jurisdiction']).toEqual(JURISDICTION_2);
      expect(arg['caseType']).toEqual(CASE_TYPES_2[2]);
      expect(arg['formGroup'].value).toEqual(formGroup.value);
      expect(workbasketHandler.applyFilters).toHaveBeenCalledTimes(1);
    });
  });

  it('should submit all selected case states when apply button is clicked', () => {
    component.selected.jurisdiction = JURISDICTION_2;
    component.selected.caseType = CASE_TYPES_2[1];
    component.selected.caseState = CASE_TYPES_2[1].states;

    workbasketHandler.applyFilters.calls.reset();
    component.apply(false);

    expect(workbasketHandler.applyFilters).toHaveBeenCalledWith({
      selected: component.selected,
      queryParams: {
        jurisdiction: JURISDICTION_2.id,
        'case-type': CASE_TYPES_2[1].id,
        'case-state': 'S1,S2'
      }
    });
  });

  it('should remove any "_judicialUserControl"-suffixed FormControl values from the FormGroup value to be stored locally', () => {
    const control = new FormControl('test');
    const judicialUserControl = new FormControl('judicialUser1');
    const formControls = {
      name: control,
      j1_judicialUserControl: judicialUserControl
    };
    const formGroup = new FormGroup(formControls);
    component.formGroup = formGroup;
    component.selected.jurisdiction = JURISDICTION_2;
    component.selected.caseType = CASE_TYPES_2[2];
    component.selected.caseState = [DEFAULT_CASE_STATE];

    workbasketHandler.applyFilters.calls.reset();

    const button = de.query(By.css('button'));
    button.nativeElement.click();

    fixture.detectChanges();
    // The "j1_judicialUserControl" property is expected to have been removed, leaving just the "name" property
    // Need to check the second call to windowService.setLocalStorage(); the first one is for "savedQueryParams"
    expect(windowService.setLocalStorage.calls.argsFor(1)).toEqual(
      ['workbasket-filter-form-group-value', JSON.stringify({ name: 'test' })]);
  });

  it('should update form group filters', () => {
    const formGroupLS = {
      regionList: 'london',
      londonFRCList: 'london',
      londonCourtList: 'FR_londonList_10',
      southEastFRCList: null,
      thamesvalleyCourtList: null
    };
    windowService.getLocalStorage.and.returnValue(JSON.stringify(formGroupLS));

    const formControls = {
      regionList: new FormControl('southeast'),
      londonFRCList: new FormControl('london'),
      londonCourtList: new FormControl('FR_londonList_10'),
      southEastFRCList: new FormControl('thamesvalley'),
      thamesvalleyCourtList: new FormControl('FR_thamesvalleyList_2')
    };
    component.formGroup = new FormGroup(formControls);

    component.updateFormGroupFilters();
    expect(component.formGroup.get('londonFRCList').value).toBe(null);
    expect(component.formGroup.get('londonCourtList').value).toBe(null);
  });

  it('should announce the selected jurisdiction and case type via the JurisdictionService when filters are applied', () => {
    spyOn(jurisdictionService, 'announceSelectedJurisdiction');
    component.selected.jurisdiction = JURISDICTION_2;
    component.selected.caseType = CASE_TYPES_2[0];
    component.apply(false);
    expect(component.selected.jurisdiction.currentCaseType).toEqual(CASE_TYPES_2[0]);
    expect(jurisdictionService.announceSelectedJurisdiction).toHaveBeenCalledWith(component.selected.jurisdiction);
  });
});

describe('with defaults and CRUD', () => {
  beforeEach(async () => {
    workbasketHandler = createSpyObj('workbasketHandler', ['applyFilters']);
    router = createSpyObj<Router>('router', ['navigate']);
    router.navigate.and.returnValue(Promise.resolve('someResult'));
    alertService = createSpyObj<AlertService>('alertService', ['isPreserveAlerts', 'setPreserveAlerts']);
    resetCaseTypes(JURISDICTION_2, CRUD_FILTERED_CASE_TYPES);
    orderService = createSpyObj('orderService', ['sortAsc']);
    workbasketInputFilterService = createSpyObj<WorkbasketInputFilterService>('workbasketInputFilterService', ['getWorkbasketInputs']);
    workbasketInputFilterService.getWorkbasketInputs.and.returnValue(createObservableFrom(TEST_WORKBASKET_INPUTS));
    windowService = createSpyObj('windowService', ['setLocalStorage', 'getLocalStorage', 'removeLocalStorage']);
    jurisdictionService = new JurisdictionService(httpService);
    activatedRoute = {
      queryParams: of({}),
      snapshot: {
        queryParams: {}
      }
    };

    TestBed
      .configureTestingModule({
        imports: [
          FormsModule,
          ReactiveFormsModule,
          ConditionalShowModule
        ],
        declarations: [
          CaseStateMultiSelectComponent,
          WorkbasketFiltersComponent,
          FieldWriteComponent,
          MockRpxTranslatePipe
        ],
        providers: [
          { provide: Router, useValue: router },
          { provide: ActivatedRoute, useValue: activatedRoute },
          { provide: OrderService, useValue: orderService },
          { provide: WorkbasketInputFilterService, useValue: workbasketInputFilterService },
          { provide: JurisdictionService, useValue: jurisdictionService },
          { provide: AlertService, useValue: alertService },
          { provide: WindowService, useValue: windowService }
        ],
        schemas: [CUSTOM_ELEMENTS_SCHEMA]
      })
      .compileComponents();
    fixture = TestBed.createComponent(WorkbasketFiltersComponent);
    component = fixture.componentInstance;
    component.jurisdictions = [
      JURISDICTION_1,
      JURISDICTION_2
    ];
    component.formGroup = TEST_FORM_GROUP;
    component.defaults = {
      jurisdiction_id: JURISDICTION_2.id,
      case_type_id: CASE_TYPES_2[1].id,
      state_id: CASE_TYPES_2[1].states[1].id
    };
    component.onApply.subscribe(workbasketHandler.applyFilters);

    de = fixture.debugElement;
    fixture.detectChanges();
  });

  afterAll(() => {
    TestBed.resetTestingModule();
  });

  it('should populate case types drop down with CRUD filtered case types and sort states', waitForAsync(() => {
    component.onJurisdictionIdChange();
    fixture.detectChanges();

    fixture
      .whenStable()
      .then(() => {
        const selector = de.query(By.css('#wb-case-type'));
        expect(selector.children.length).toEqual(2);

        const juris1 = selector.children[0];
        expect(juris1.nativeElement.textContent).toEqual(CRUD_FILTERED_CASE_TYPES[0].name);

        const juris2 = selector.children[1];
        expect(juris2.nativeElement.textContent).toEqual(CRUD_FILTERED_CASE_TYPES[1].name);

        expect(orderService.sortAsc).toHaveBeenCalled();
      });
  }));

  it('should select first case type from a case types drop down if default is filtered out due to CRUD', () => {
    component.selected.caseType = CRUD_FILTERED_CASE_TYPES[0];
    const selector = de.query(By.css('#wb-case-type'));
    expect(selector.nativeElement.selectedIndex).toEqual(0);
    expect(component.selected.caseType).toBe(CRUD_FILTERED_CASE_TYPES[0]);
  });

  it('should select first state from a states drop down if default is filtered out due to CRUD', () => {
    component.selected.caseType = CRUD_FILTERED_CASE_TYPES[0];
    const selector = de.query(By.css('#wb-case-state'));
    component.defaults.state_id = CRUD_FILTERED_CASE_TYPES[0].states[0].id;
    expect(selector.nativeElement.textContent).toContain('Any');
    expect(component.selected.caseState).toEqual([]);
  });
});

describe('with defaults and CRUD and empty case types', () => {
  beforeEach(async () => {
    workbasketHandler = createSpyObj('workbasketHandler', ['applyFilters']);
    router = createSpyObj<Router>('router', ['navigate']);
    router.navigate.and.returnValue(Promise.resolve('someResult'));
    alertService = createSpyObj<AlertService>('alertService', ['isPreserveAlerts', 'setPreserveAlerts']);
    resetCaseTypes(JURISDICTION_2, EMPTY_CASE_TYPES);
    orderService = createSpyObj('orderService', ['sortAsc']);
    workbasketInputFilterService = createSpyObj<WorkbasketInputFilterService>('workbasketInputFilterService', ['getWorkbasketInputs']);
    workbasketInputFilterService.getWorkbasketInputs.and.returnValue(createObservableFrom(TEST_WORKBASKET_INPUTS));
    windowService = createSpyObj('windowService', ['setLocalStorage', 'getLocalStorage', 'removeLocalStorage']);

    jurisdictionService = new JurisdictionService(httpService);
    activatedRoute = {
      queryParams: of({}),
      snapshot: {
        queryParams: {}
      }
    };

    TestBed
      .configureTestingModule({
        imports: [
          FormsModule,
          ReactiveFormsModule,
          ConditionalShowModule
        ],
        declarations: [
          CaseStateMultiSelectComponent,
          WorkbasketFiltersComponent,
          FieldWriteComponent,
          MockRpxTranslatePipe
        ],
        providers: [
          { provide: Router, useValue: router },
          { provide: ActivatedRoute, useValue: activatedRoute },
          { provide: OrderService, useValue: orderService },
          { provide: WorkbasketInputFilterService, useValue: workbasketInputFilterService },
          { provide: JurisdictionService, useValue: jurisdictionService },
          { provide: AlertService, useValue: alertService },
          { provide: WindowService, useValue: windowService }
        ],
        schemas: [CUSTOM_ELEMENTS_SCHEMA]
      })
      .compileComponents();
    fixture = TestBed.createComponent(WorkbasketFiltersComponent);
    component = fixture.componentInstance;

    component.jurisdictions = [
      JURISDICTION_1,
      JURISDICTION_2
    ];
    component.formGroup = TEST_FORM_GROUP;
    component.defaults = {
      jurisdiction_id: JURISDICTION_2.id,
      case_type_id: CRUD_FILTERED_CASE_TYPES[0].id,
      state_id: CRUD_FILTERED_CASE_TYPES[0].states[0].id
    };
    component.onApply.subscribe(workbasketHandler.applyFilters);

    de = fixture.debugElement;
    fixture.detectChanges();
  });

  afterAll(() => {
    TestBed.resetTestingModule();
  });

  it('should disable case type dropdown if default is filtered out due to CRUD and no other case types', () => {
    const caseTypeSelector = de.query(By.css('#wb-case-type'));
    expect(caseTypeSelector.nativeElement.disabled).toBeTruthy();

    const stateSelector = de.query(By.css('#wb-case-state'));
    expect(stateSelector.nativeElement.disabled).toBeTruthy();

    expect(orderService.sortAsc).not.toHaveBeenCalled();
  });
});

describe('with defaults and CRUD and type with empty case states', () => {
  beforeEach(async () => {
    workbasketHandler = createSpyObj('workbasketHandler', ['applyFilters']);
    router = createSpyObj<Router>('router', ['navigate']);
    router.navigate.and.returnValue(Promise.resolve('someResult'));
    alertService = createSpyObj<AlertService>('alertService', ['isPreserveAlerts', 'setPreserveAlerts']);
    resetCaseTypes(JURISDICTION_2, CASE_TYPE_WITH_EMPTY_STATES);
    orderService = createSpyObj('orderService', ['sortAsc']);
    windowService = createSpyObj('windowService', ['setLocalStorage', 'getLocalStorage', 'removeLocalStorage']);
    workbasketInputFilterService = createSpyObj<WorkbasketInputFilterService>('workbasketInputFilterService', ['getWorkbasketInputs']);
    workbasketInputFilterService.getWorkbasketInputs.and.returnValue(createObservableFrom(TEST_WORKBASKET_INPUTS));
    jurisdictionService = new JurisdictionService(httpService);
    activatedRoute = {
      queryParams: of({}),
      snapshot: {
        queryParams: {}
      }
    };

    TestBed
      .configureTestingModule({
        imports: [
          FormsModule,
          ReactiveFormsModule,
          ConditionalShowModule
        ],
        declarations: [
          CaseStateMultiSelectComponent,
          WorkbasketFiltersComponent,
          FieldWriteComponent,
          MockRpxTranslatePipe
        ],
        providers: [
          { provide: Router, useValue: router },
          { provide: ActivatedRoute, useValue: activatedRoute },
          { provide: OrderService, useValue: orderService },
          { provide: WorkbasketInputFilterService, useValue: workbasketInputFilterService },
          { provide: JurisdictionService, useValue: jurisdictionService },
          { provide: AlertService, useValue: alertService },
          { provide: WindowService, useValue: windowService }
        ],
        schemas: [CUSTOM_ELEMENTS_SCHEMA]
      })
      .compileComponents();
    fixture = TestBed.createComponent(WorkbasketFiltersComponent);
    component = fixture.componentInstance;

    component.jurisdictions = [
      JURISDICTION_1,
      JURISDICTION_2
    ];
    component.formGroup = TEST_FORM_GROUP;
    component.defaults = {
      jurisdiction_id: JURISDICTION_2.id,
      case_type_id: CRUD_FILTERED_CASE_TYPES[1].id,
      state_id: CRUD_FILTERED_CASE_TYPES[0].states[0].id
    };
    component.onApply.subscribe(workbasketHandler.applyFilters);

    de = fixture.debugElement;
    fixture.detectChanges();
  });

  afterAll(() => {
    TestBed.resetTestingModule();
  });

  it('should disable states dropdown if default is filtered out due to CRUD and no other states', () => {
    const caseTypeSelector = de.query(By.css('#wb-case-type'));
    expect(caseTypeSelector.nativeElement.disabled).toBeFalsy();
    expect(caseTypeSelector.nativeElement.selectedIndex).toEqual(0);
    expect(component.selected.caseType).toBe(CASE_TYPE_WITH_EMPTY_STATES[0]);

    const stateSelector = de.query(By.css('#wb-case-state'));
    expect(stateSelector.nativeElement.disabled).toBeTruthy();
    expect(orderService.sortAsc).toHaveBeenCalled();
  });
});

describe('with query parameters', () => {

  const QUERY_PARAMS = {
    [WorkbasketFiltersComponent.PARAM_JURISDICTION]: 'J1',
    [WorkbasketFiltersComponent.PARAM_CASE_TYPE]: 'CT0',
    [WorkbasketFiltersComponent.PARAM_CASE_STATE]: 'S01,S02'
  };

  beforeEach(async () => {
    workbasketHandler = createSpyObj('workbasketHandler', ['applyFilters']);
    router = createSpyObj<Router>('router', ['navigate']);
    router.navigate.and.returnValue(Promise.resolve('someResult'));
    resetCaseTypes(JURISDICTION_1, CASE_TYPES_1);
    orderService = createSpyObj('orderService', ['sortAsc']);
    workbasketInputFilterService = createSpyObj<WorkbasketInputFilterService>('workbasketInputFilterService', ['getWorkbasketInputs']);
    workbasketInputFilterService.getWorkbasketInputs.and.returnValue(createObservableFrom(TEST_WORKBASKET_INPUTS));
    windowService = createSpyObj('windowService', ['setLocalStorage', 'getLocalStorage', 'removeLocalStorage']);
    alertService = createSpyObj<AlertService>('alertService', ['isPreserveAlerts', 'setPreserveAlerts']);
    activatedRoute = {
      queryParams: of(QUERY_PARAMS),
      snapshot: {
        queryParams: QUERY_PARAMS
      }
    };

    TestBed
      .configureTestingModule({
        imports: [
          FormsModule,
          ReactiveFormsModule,
          ConditionalShowModule
        ],
        declarations: [
          CaseStateMultiSelectComponent,
          WorkbasketFiltersComponent,
          FieldWriteComponent,
          MockRpxTranslatePipe
        ],
        providers: [
          { provide: Router, useValue: router },
          { provide: ActivatedRoute, useValue: activatedRoute },
          { provide: OrderService, useValue: orderService },
          { provide: WorkbasketInputFilterService, useValue: workbasketInputFilterService },
          { provide: JurisdictionService, useValue: jurisdictionService },
          { provide: AlertService, useValue: alertService },
          { provide: WindowService, useValue: windowService }
        ],
        schemas: [CUSTOM_ELEMENTS_SCHEMA]
      })
      .compileComponents();
    fixture = TestBed.createComponent(WorkbasketFiltersComponent);
    component = fixture.componentInstance;

    component.jurisdictions = [
      JURISDICTION_1,
      JURISDICTION_2
    ];
    component.formGroup = TEST_FORM_GROUP;
    component.defaults = {
      jurisdiction_id: JURISDICTION_2.id,
      case_type_id: DEFAULT_CASE_TYPE.id,
      state_id: DEFAULT_CASE_STATE.id
    };
    component.onApply.subscribe(workbasketHandler.applyFilters);

    de = fixture.debugElement;
    fixture.detectChanges();
  });

  afterAll(() => {
    TestBed.resetTestingModule();
  });

  it('should initially select jurisdiction based on query parameter', () => {
    expect(component.selected.jurisdiction).toBe(JURISDICTION_1);
  });

  it('should initially select case type based on query parameter', () => {
    expect(component.selected.caseType).toEqual(CASE_TYPES_1[0]);
  });

  it('should initially select case state based on query parameter', () => {
    expect(component.selected.caseState).toEqual(CASE_TYPES_1[0].states);
  });

  it('should restore a single case state query parameter as an array', () => {
    const selectedStates = (component as any).selectCaseStates(CASE_TYPES_1[0], {
      queryParams: {
        [WorkbasketFiltersComponent.PARAM_CASE_STATE]: 'S02'
      }
    });

    expect(selectedStates).toEqual([CASE_TYPES_1[0].states[1]]);
  });

});

describe('with invalid query parameters: jurisdiction and empty case types', () => {

  const QUERY_PARAMS = {
    [WorkbasketFiltersComponent.PARAM_JURISDICTION]: 'FALSE',
    [WorkbasketFiltersComponent.PARAM_CASE_TYPE]: 'CT0',
    [WorkbasketFiltersComponent.PARAM_CASE_STATE]: 'S02'
  };

  beforeEach(async () => {
    workbasketHandler = createSpyObj('workbasketHandler', ['applyFilters']);
    router = createSpyObj<Router>('router', ['navigate']);
    router.navigate.and.returnValue(Promise.resolve('someResult'));
    alertService = createSpyObj<AlertService>('alertService', ['isPreserveAlerts', 'setPreserveAlerts']);
    resetCaseTypes(JURISDICTION_2, EMPTY_CASE_TYPES);
    orderService = createSpyObj('orderService', ['sortAsc']);
    workbasketInputFilterService = createSpyObj<WorkbasketInputFilterService>('workbasketInputFilterService', ['getWorkbasketInputs']);
    workbasketInputFilterService.getWorkbasketInputs.and.returnValue(createObservableFrom(TEST_WORKBASKET_INPUTS));
    windowService = createSpyObj('windowService', ['setLocalStorage', 'getLocalStorage', 'removeLocalStorage']);
    windowService.getLocalStorage.and.returnValue(JSON.stringify(QUERY_PARAMS));
    activatedRoute = {
      queryParams: of(QUERY_PARAMS),
      snapshot: {
        queryParams: QUERY_PARAMS
      }
    };

    TestBed
      .configureTestingModule({
        imports: [
          FormsModule,
          ReactiveFormsModule,
          ConditionalShowModule
        ],
        declarations: [
          CaseStateMultiSelectComponent,
          WorkbasketFiltersComponent,
          FieldWriteComponent,
          MockRpxTranslatePipe
        ],
        providers: [
          { provide: Router, useValue: router },
          { provide: ActivatedRoute, useValue: activatedRoute },
          { provide: OrderService, useValue: orderService },
          { provide: WorkbasketInputFilterService, useValue: workbasketInputFilterService },
          { provide: JurisdictionService, useValue: jurisdictionService },
          { provide: AlertService, useValue: alertService },
          { provide: WindowService, useValue: windowService }
        ],
        schemas: [CUSTOM_ELEMENTS_SCHEMA]
      })
      .compileComponents();
    fixture = TestBed.createComponent(WorkbasketFiltersComponent);
    component = fixture.componentInstance;

    component.jurisdictions = [
      JURISDICTION_1,
      JURISDICTION_2,
      JURISDICTION_3
    ];
    component.formGroup = TEST_FORM_GROUP;
    component.defaults = {
      jurisdiction_id: JURISDICTION_3.id,
      case_type_id: CASE_TYPES_1[0].id,
      state_id: DEFAULT_CASE_STATE.id
    };
    component.onApply.subscribe(workbasketHandler.applyFilters);

    de = fixture.debugElement;
    fixture.detectChanges();
  });

  afterAll(() => {
    TestBed.resetTestingModule();
  });

  it('should select default values after ngOnInit', fakeAsync(() => {
    component.ngOnInit();
    tick(); // Simulate the passage of time to trigger subscriptions
    expect(component.selected.jurisdiction).toEqual(JURISDICTION_3);
    expect(component.selected.caseType).toEqual(CASE_TYPES_1[0]);
    expect(component.selected.caseState).toEqual([]);
  }));
});

describe('with no defaults', () => {
  const SELECT_A_VALUE = 'Select a value';
  const JURISDICTION_ONE: Jurisdiction = {
    id: 'J1',
    name: 'Jurisdiction 1',
    description: '',
    caseTypes: CASE_TYPES_1
  };

  beforeEach(async () => {
    workbasketHandler = createSpyObj('workbasketHandler', ['applyFilters']);
    router = createSpyObj<Router>('router', ['navigate']);
    router.navigate.and.returnValue(Promise.resolve('someResult'));
    alertService = createSpyObj<AlertService>('alertService', ['isPreserveAlerts', 'setPreserveAlerts']);
    orderService = createSpyObj('orderService', ['sortAsc']);
    workbasketInputFilterService = createSpyObj<WorkbasketInputFilterService>('workbasketInputFilterService', ['getWorkbasketInputs']);
    workbasketInputFilterService.getWorkbasketInputs.and.returnValue(createObservableFrom(TEST_WORKBASKET_INPUTS));
    jurisdictionService = new JurisdictionService(httpService);
    windowService = createSpyObj<WindowService>('windowService', ['clearSessionStorage', 'locationAssign',
      'getLocalStorage', 'setLocalStorage', 'removeLocalStorage']);
    windowService.getLocalStorage.and.returnValue('{}');
    activatedRoute = {
      queryParams: of({}),
      snapshot: {
        queryParams: {}
      }
    };

    TestBed
      .configureTestingModule({
        imports: [
          FormsModule,
          ReactiveFormsModule,
          ConditionalShowModule
        ],
        declarations: [
          CaseStateMultiSelectComponent,
          WorkbasketFiltersComponent,
          FieldWriteComponent,
          MockRpxTranslatePipe
        ],
        providers: [
          { provide: Router, useValue: router },
          { provide: ActivatedRoute, useValue: activatedRoute },
          { provide: OrderService, useValue: orderService },
          { provide: WorkbasketInputFilterService, useValue: workbasketInputFilterService },
          { provide: JurisdictionService, useValue: jurisdictionService },
          { provide: AlertService, useValue: alertService },
          { provide: WindowService, useValue: windowService }
        ],
        schemas: [CUSTOM_ELEMENTS_SCHEMA]
      })
      .compileComponents();
    fixture = TestBed.createComponent(WorkbasketFiltersComponent);
    component = fixture.componentInstance;

    component.jurisdictions = [
      JURISDICTION_ONE
    ];
    component.formGroup = TEST_FORM_GROUP;
    component.defaults = {};
    component.onApply.subscribe(workbasketHandler.applyFilters);

    de = fixture.debugElement;
    fixture.detectChanges();
  });

  afterAll(() => {
    TestBed.resetTestingModule();
  });

  it('should have disabled button', () => {
    component.selected.jurisdiction = JURISDICTION_2;
    component.selected.caseType = null;
    component.selected.caseState = [];

    fixture.detectChanges();
    const button = de.query($APPLY_BUTTON);
    expect(button.nativeElement.disabled).toBeTruthy();
  });

  it('should initialise jurisdiction selector with "Select a value"', () => {
    const selector = de.query(By.css('#wb-jurisdiction'));

    expect(selector.children.length).toEqual(2);

    expect(selector.children[0].nativeElement.textContent).toEqual(SELECT_A_VALUE);

    expect(selector.nativeElement.selectedIndex).toEqual(0);

  });

  it('should initialise case type with types from selected jurisdiction and index should be "Select a value" ', async () => {
    component.selected.jurisdiction = JURISDICTION_ONE;
    fixture.detectChanges();

    component.onJurisdictionIdChange();
    fixture.detectChanges();

    await fixture
      .whenStable()
      .then(() => {
        let selector = de.query(By.css('#wb-jurisdiction'));
        expect(selector.nativeElement.selectedIndex).toEqual(1);
        expect(component.selected.jurisdiction).toBe(JURISDICTION_ONE);

        selector = de.query(By.css('#wb-case-type'));

        expect(selector.children.length).toEqual(2);
        expect(selector.children[0].nativeElement.textContent).toEqual(SELECT_A_VALUE);
        expect(selector.nativeElement.selectedIndex).toEqual(0);
      });
  });

  it('should initialise case state with states from selected case type and index should be first state ', async () => {
    component.selected.jurisdiction = JURISDICTION_ONE;
    component.onJurisdictionIdChange();
    fixture.detectChanges();

    component.selected.caseType = CASE_TYPES_1[0];
    fixture.detectChanges();

    component.onCaseTypeIdChange();
    fixture.detectChanges();

    await fixture
      .whenStable()
      .then(() => {
        let selector = de.query(By.css('#wb-case-type'));
        expect(selector.nativeElement.selectedIndex).toEqual(1);
        expect(component.selected.caseType).toBe(CASE_TYPES_1[0]);

        selector = de.query(By.css('#wb-case-state'));

        expect(selector.nativeElement.textContent).toContain('Any');
        expect(component.selected.caseState).toEqual([]);
      });
  });

  it('should remove local storage and clear selected fields once reset button is clicked', fakeAsync(() => {
    // Set some initial values for the jurisdiction, case type and case state
    component.selected.jurisdiction = JURISDICTION_ONE;
    component.onJurisdictionIdChange();
    component.selected.caseType = CASE_TYPES_1[0];
    component.onCaseTypeIdChange();
    component.selected.caseState = [CASE_TYPES_1[0].states[0]];
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
    let selector = de.query(By.css('#wb-jurisdiction'));
    expect(selector.nativeElement.selectedIndex).toEqual(1);
    selector = de.query(By.css('#wb-case-type'));
    expect(selector.nativeElement.selectedIndex).toEqual(1);
    selector = de.query(By.css('#wb-case-state'));
    expect(selector.nativeElement.textContent).toContain(CASE_TYPES_1[0].states[0].name);

    spyOn(component, 'apply').and.callThrough();
    component.reset();
    // Use same time interval as the component does for setTimeout() in the reset() function
    tick(500);
    fixture.detectChanges();

    selector = de.query(By.css('#wb-jurisdiction'));
    // Jurisdiction selection is left unchanged
    expect(selector.nativeElement.selectedIndex).toEqual(1);
    expect(selector.children[0].nativeElement.textContent).toEqual(SELECT_A_VALUE);
    expect(selector.children[1].nativeElement.textContent).toEqual(JURISDICTION_ONE.name);
    selector = de.query(By.css('#wb-case-type'));
    expect(selector.children[0].nativeElement.textContent).toEqual(SELECT_A_VALUE);
    expect(selector.nativeElement.selectedIndex).toEqual(0);
    selector = de.query(By.css('#wb-case-state'));
    expect(selector.nativeElement.textContent).toContain('Any');
    expect(component.selected.caseState).toEqual([]);

    expect(windowService.removeLocalStorage).toHaveBeenCalledWith('workbasket-filter-form-group-value');
    expect(windowService.removeLocalStorage).toHaveBeenCalledWith('savedQueryParams');
    expect(component.apply).toHaveBeenCalledWith(true);
    expect(windowService.setLocalStorage).toHaveBeenCalledWith('savedQueryParams', jasmine.any(String));
  }));

  it('should reset the state filter to Any when the current route has a saved state', fakeAsync(() => {
    activatedRoute.snapshot.queryParams = {
      [WorkbasketFiltersComponent.PARAM_JURISDICTION]: JURISDICTION_ONE.id,
      [WorkbasketFiltersComponent.PARAM_CASE_TYPE]: CASE_TYPES_1[0].id,
      [WorkbasketFiltersComponent.PARAM_CASE_STATE]: CASE_TYPES_1[0].states[0].id
    };
    component.selected.jurisdiction = JURISDICTION_ONE;
    component.onJurisdictionIdChange();
    component.selected.caseType = CASE_TYPES_1[0];
    component.onCaseTypeIdChange();
    component.selected.caseState = [CASE_TYPES_1[0].states[0]];
    fixture.detectChanges();

    component.reset();
    tick(500);
    fixture.detectChanges();

    expect(component.selected.caseState).toEqual([]);
    expect(de.query(By.css('#wb-case-state')).nativeElement.textContent).toContain('Any');
    expect(workbasketHandler.applyFilters.calls.mostRecent().args[0].queryParams['case-state']).toBeUndefined();
  }));

  it('should call scrollTo when scrollToTop is called', () => {
    // Mock the current scroll position as 100
    Object.defineProperty(document.documentElement, 'scrollTop', { value: 100, writable: true });
    const scrollToSpy = spyOn(window, 'scrollTo');
    component.scrollToTop();
    expect(scrollToSpy).toHaveBeenCalled();
  });
});

function resetCaseTypes(jurisdiction: Jurisdiction, caseTypes: CaseType[]) {
  jurisdiction.caseTypes.splice(0, jurisdiction.caseTypes.length);
  caseTypes.forEach(caseType => jurisdiction.caseTypes.push(caseType));
}

function createObservableFrom<T>(param: T): Observable<T> {
  return Observable.create(observer => {
    observer.next(param);
    observer.complete();
  });
}

function createWBInput(theLabel: string, theOrder: number, theId: string, fieldTypeId: string,
  theType: FieldTypeEnum, elementPath: string, theValue: string, theMetadata: boolean): WorkbasketInputModel {
  return {
    label: theLabel,
    order: theOrder,
    field: {
      id: theId,
      field_type: {
        id: fieldTypeId,
        type: theType
      },
      elementPath,
      value: theValue,
      metadata: theMetadata
    }
  };
}
