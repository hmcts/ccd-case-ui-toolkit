import { CUSTOM_ELEMENTS_SCHEMA, DebugElement, Type } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import {
  ActivatedRoute,
  ActivatedRouteSnapshot,
  Data,
  ParamMap,
  Params,
  Route,
  UrlSegment
} from '@angular/router';
import { BehaviorSubject, Observable } from 'rxjs';
import { CaseNotifier } from '..';
import { CaseField, CaseView, OrderService } from '../..';
import { AbstractAppConfig } from '../../../app.config';
import { CaseViewerComponent } from './case-viewer.component';
import createSpyObj = jasmine.createSpyObj;

const CASE_VIEW_FROM_ROUTE: CaseView = {
  case_type: {
    id: 'case_view_1_type_id',
    name: 'case view 1 type',
    jurisdiction: {
      id: 'case_view_1_jurisdiction_id',
      name: 'case view 1 jurisdiction',
    },
  },
  state: {
    id: 'case_view_1_state_id',
    name: 'case view 1 state',
  },
  channels: [],
  tabs: [],
  triggers: [],
  events: [],
  metadataFields: [],
};

const META_DATA_FIELD_WITH_CHALLENGED_ACCESS: CaseField = new CaseField();
META_DATA_FIELD_WITH_CHALLENGED_ACCESS.id = '[ACCESS_PROCESS]';
META_DATA_FIELD_WITH_CHALLENGED_ACCESS.value = 'CHALLENGED';

const CASE_VIEW_FROM_ROUTE_WITH_CHALLENGED_ACCESS: CaseView = {
  case_type: {
    id: 'case_view_1_type_id',
    name: 'case view 1 type',
    jurisdiction: {
      id: 'case_view_1_jurisdiction_id',
      name: 'case view 1 jurisdiction',
    },
  },
  state: {
    id: 'case_view_1_state_id',
    name: 'case view 1 state',
  },
  channels: [],
  tabs: [],
  triggers: [],
  events: [],
  metadataFields: [META_DATA_FIELD_WITH_CHALLENGED_ACCESS],
};

const CASE_VIEW_FROM_CASE_NOTIFIER: CaseView = {
  case_type: {
    id: 'case_view_2_type_id',
    name: 'case view 2 type',
    jurisdiction: {
      id: 'case_view_2_jurisdiction_id',
      name: 'case view 2 jurisdiction',
    },
  },
  state: {
    id: 'case_view_2_state_id',
    name: 'case view 2 state',
  },
  channels: [],
  tabs: [],
  triggers: [],
  events: [],
  metadataFields: [],
};

class MockActivatedRouteSnapshot implements ActivatedRouteSnapshot {
  public url: UrlSegment[];
  public params: Params;
  public title: string;
  public queryParams: Params;
  public fragment: string;
  public data: Data;
  public outlet: string;
  public component: Type<any>;
  public readonly routeConfig: Route | null;
  public readonly root: ActivatedRouteSnapshot;
  public readonly parent: ActivatedRouteSnapshot | null;
  public readonly firstChild: ActivatedRouteSnapshot | null;
  public readonly children: ActivatedRouteSnapshot[];
  public readonly pathFromRoot: ActivatedRouteSnapshot[];
  public readonly paramMap: ParamMap;
  public readonly queryParamMap: ParamMap;
  public toString(): string {
    return '';
  }
}

class MockActivatedRoute implements ActivatedRoute {
  public snapshot: ActivatedRouteSnapshot;
  public url: Observable<UrlSegment[]>;
  public title: Observable<string>;
  public params: Observable<Params>;
  public queryParams: Observable<Params>;
  public fragment: Observable<string>;
  public data: Observable<Data>;
  public outlet: string;
  public component: Type<any>;
  public routeConfig: Route;
  public root: ActivatedRoute;
  public parent: ActivatedRoute;
  public firstChild: ActivatedRoute;
  public children: ActivatedRoute[];
  public pathFromRoot: ActivatedRoute[];
  public paramMap: Observable<ParamMap>;
  public queryParamMap: Observable<ParamMap>;
  public toString(): string {
    return '';
  }
}

describe('CaseViewerComponent', () => {
  let fixture: ComponentFixture<CaseViewerComponent>;
  let component: CaseViewerComponent;
  let de: DebugElement;

  const mockActivatedRoute = new MockActivatedRoute();
  let casesService: any;
  casesService = createSpyObj('casesService', ['getCaseViewV2']);
  const mockAppConfig = createSpyObj('AbstractAppConfig', [
    'getAccessManagementBasicViewMock'
  ]);

  const mockCaseNotifier = new CaseNotifier(casesService);
  mockCaseNotifier.caseView = new BehaviorSubject(null).asObservable();

  mockActivatedRoute.snapshot = new MockActivatedRouteSnapshot();
  mockActivatedRoute.snapshot.data = {} as Data;

  mockAppConfig.getAccessManagementBasicViewMock.and.returnValue({ active: false });

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [CaseViewerComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
        { provide: CaseNotifier, useValue: mockCaseNotifier },
        { provide: AbstractAppConfig, useValue: mockAppConfig },
        { provide: OrderService, useValue: new OrderService() }
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CaseViewerComponent);
    component = fixture.componentInstance;
    de = fixture.debugElement;
    mockActivatedRoute.snapshot.data = {} as Data;
    mockCaseNotifier.caseView = new BehaviorSubject(null).asObservable();
    fixture.detectChanges();
  }));

  describe('isDataLoaded()', () => {
    it('should return false if caseDetails is null', () => {
      expect(component.isDataLoaded()).toBeFalsy();
    });

    it('should return true if caseDetails is full', () => {
      mockActivatedRoute.snapshot.data = { case: CASE_VIEW_FROM_ROUTE } as Data;
      fixture.detectChanges();
      component.loadCaseDetails();
      expect(component.isDataLoaded()).toBeTruthy();
    });
  });

  describe('loadCaseDetails()', () => {
    it('should use the caseDetails input before route data', () => {
      const inputCaseDetails = {
        ...CASE_VIEW_FROM_ROUTE,
        case_type: {
          ...CASE_VIEW_FROM_ROUTE.case_type,
          id: 'case_view_from_input_type_id'
        },
        tabs: [{ id: 'input-tab', label: 'Input tab', fields: [] }]
      } as CaseView;
      mockActivatedRoute.snapshot.data = { case: CASE_VIEW_FROM_ROUTE } as Data;
      component.caseDetails = inputCaseDetails;

      component.loadCaseDetails();

      expect(component.caseDetails).toBe(inputCaseDetails);
      expect(component.caseDetails.case_type.id).toEqual('case_view_from_input_type_id');
      expect(component.caseDetails.tabs[0].id).toEqual('input-tab');
    });

    it('should assign caseDetails in activatedRoute', () => {
      mockActivatedRoute.snapshot.data = { case: CASE_VIEW_FROM_ROUTE } as Data;
      fixture.detectChanges();
      component.loadCaseDetails();
      expect(component.caseDetails.case_type.id).toEqual('case_view_1_type_id');
    });

    it('should check caseNotifier if caseDetails is not in activatedRoute', () => {
      mockActivatedRoute.snapshot.data = {} as Data;
      mockCaseNotifier.caseView = new BehaviorSubject(
        CASE_VIEW_FROM_CASE_NOTIFIER
      ).asObservable();
      fixture.detectChanges();
      component.loadCaseDetails();
      expect(component.caseDetails.case_type.id).toEqual('case_view_2_type_id');
    });

    it('should append _ to duplicate tab', () => {
      mockActivatedRoute.snapshot.data = { case: CASE_VIEW_FROM_ROUTE } as Data;
      mockActivatedRoute.snapshot.data.case.tabs = [
        { id: '4', label: 'Application', fields: [] },
        { id: '2', label: 'Payment', fields: [] },
        { id: '3', label: 'Application', fields: [] },
        { id: '4', label: 'Payment', fields: [] },
        { id: '1', label: 'AOS', fields: [] }
      ];
      fixture.detectChanges();
      component.loadCaseDetails();
      const expected = [
        { id: '4', label: 'Application', fields: [] },
        { id: '2', label: 'Payment', fields: [] },
        { id: '3', label: 'Application_', fields: [] },
        { id: '4', label: 'Payment_', fields: [] },
        { id: '1', label: 'AOS', fields: [] }
      ];
      expect(component.caseDetails.tabs).toEqual(expected);
    });
  });

  describe('caseDetails input changes', () => {
    for (const accessType of ['CHALLENGED', 'SPECIFIC']) {
      it(`renders the basic view and normalizes tabs when the case changes to ${accessType}`, () => {
        fixture.componentRef.setInput('caseDetails', { ...CASE_VIEW_FROM_ROUTE, tabs: [] });
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('ccd-case-full-access-view')).not.toBeNull();

        const restrictedCase = {
          ...CASE_VIEW_FROM_ROUTE,
          metadataFields: [
            { id: '[ACCESS_PROCESS]', value: accessType },
            { id: '[ACCESS_GRANTED]', value: 'BASIC' }
          ],
          tabs: [
            { id: 'later', label: 'Application', order: 2, fields: [] },
            { id: 'earlier', label: 'Application', order: 1, fields: [] }
          ]
        };
        fixture.componentRef.setInput('caseDetails', restrictedCase);
        fixture.detectChanges();

        const basicView = fixture.nativeElement.querySelector('ccd-case-basic-access-view');
        expect(fixture.nativeElement.querySelector('ccd-case-full-access-view')).toBeNull();
        expect(basicView.accessType).toBe(accessType);
        expect(basicView.caseDetails.tabs.map(tab => [tab.id, tab.label])).toEqual([
          ['earlier', 'Application'], ['later', 'Application_']
        ]);

        fixture.componentRef.setInput('caseDetails', { ...CASE_VIEW_FROM_ROUTE, tabs: [], metadataFields: undefined });
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('ccd-case-basic-access-view')).toBeNull();
        expect(fixture.nativeElement.querySelector('ccd-case-full-access-view')).not.toBeNull();
      });
    }

    it('processes the initial input once and ignores unrelated input changes', () => {
      const initialFixture = TestBed.createComponent(CaseViewerComponent);
      const loadCaseDetails = spyOn(initialFixture.componentInstance, 'loadCaseDetails').and.callThrough();

      initialFixture.componentRef.setInput('caseDetails', { ...CASE_VIEW_FROM_ROUTE, tabs: [] });
      initialFixture.detectChanges();
      initialFixture.componentRef.setInput('hasPrint', false);
      initialFixture.detectChanges();

      expect(loadCaseDetails).toHaveBeenCalledTimes(1);
    });

    it('listens to the notifier only while it is the case source', () => {
      const notifierCases = new BehaviorSubject(CASE_VIEW_FROM_CASE_NOTIFIER);
      mockCaseNotifier.caseView = notifierCases.asObservable();
      component.loadCaseDetails();
      expect(notifierCases.observers.length).toBe(1);

      const inputCase = { ...CASE_VIEW_FROM_ROUTE, tabs: [] };
      const nextNotifierCase = { ...CASE_VIEW_FROM_ROUTE, metadataFields: [META_DATA_FIELD_WITH_CHALLENGED_ACCESS] };
      fixture.componentRef.setInput('caseDetails', inputCase);
      fixture.detectChanges();
      expect(notifierCases.observers.length).toBe(0);
      notifierCases.next(nextNotifierCase);
      expect(component.caseDetails).toBe(inputCase);

      fixture.componentRef.setInput('caseDetails', undefined);
      fixture.detectChanges();
      expect(notifierCases.observers.length).toBe(1);
      expect(component.caseDetails).toBe(nextNotifierCase);
      expect(component.hasStandardAccess()).toBeFalse();
    });
  });

  describe('hasStandardAccess()', () => {
    it('should return true if feature toggling is false', () => {
      expect(component.hasStandardAccess()).toBeTruthy();
    });

    it('should return true if feature toggling is true and user has access other than CHALLENGED or SPECIFIC', () => {
      mockActivatedRoute.snapshot.data = { case: CASE_VIEW_FROM_ROUTE } as Data;
      fixture.detectChanges();
      component.loadCaseDetails();
      expect(component.hasStandardAccess()).toBeTruthy();
    });

    it('should return false if feature toggling is true and user has BASIC access granted', () => {
      const META_DATA_FIELD_WITH_BASIC_ACCESS: CaseField = new CaseField();
      META_DATA_FIELD_WITH_BASIC_ACCESS.id = '[ACCESS_GRANTED]';
      META_DATA_FIELD_WITH_BASIC_ACCESS.value = 'BASIC';
      CASE_VIEW_FROM_ROUTE_WITH_CHALLENGED_ACCESS.metadataFields.push(META_DATA_FIELD_WITH_BASIC_ACCESS);

      mockActivatedRoute.snapshot.data = {
        case: CASE_VIEW_FROM_ROUTE_WITH_CHALLENGED_ACCESS
      } as Data;
      fixture.detectChanges();
      component.loadCaseDetails();
      expect(component.hasStandardAccess()).toBeFalsy();
      CASE_VIEW_FROM_ROUTE_WITH_CHALLENGED_ACCESS.metadataFields.pop();
    });

    it('should return true if feature toggling is true and user has any other access granted', () => {
      const META_DATA_FIELD_WITH_BASIC_ACCESS: CaseField = new CaseField();
      META_DATA_FIELD_WITH_BASIC_ACCESS.id = '[ACCESS_GRANTED]';
      META_DATA_FIELD_WITH_BASIC_ACCESS.value = 'BASIC,CHALLENGED,STANDARD';
      CASE_VIEW_FROM_ROUTE_WITH_CHALLENGED_ACCESS.metadataFields.push(META_DATA_FIELD_WITH_BASIC_ACCESS);

      mockActivatedRoute.snapshot.data = {
        case: CASE_VIEW_FROM_ROUTE_WITH_CHALLENGED_ACCESS
      } as Data;
      fixture.detectChanges();
      component.loadCaseDetails();
      expect(component.hasStandardAccess()).toBeTruthy();
    });
  });
});
