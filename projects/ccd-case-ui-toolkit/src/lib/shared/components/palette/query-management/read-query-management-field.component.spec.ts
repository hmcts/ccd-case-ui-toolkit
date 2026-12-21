import { Component, CUSTOM_ELEMENTS_SCHEMA, Pipe, PipeTransform, ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick, waitForAsync } from '@angular/core/testing';
import { FormGroup } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { QueryListItem } from './models';
import { ReadQueryManagementFieldComponent } from './read-query-management-field.component';
import { CaseField, RoleKeyword } from '../../../domain';
import { PUI_CASE_MANAGER } from '../../../utils';
import { SessionStorageService } from '../../../services';
import { CaseNotifier } from '../..';
import { BehaviorSubject, of } from 'rxjs';
import { AbstractAppConfig } from '../../../../app.config';

@Component({
  selector: 'dummy-component',
  template: '',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
class DummyComponent { }

@Pipe({
  name: 'rpxTranslate',
  standalone: false
})
class MockTranslatePipe implements PipeTransform {
  public transform(value: any, ...args: any[]): any {
    return value;
  }
}

describe('ReadQueryManagementFieldComponent', () => {
  let component: ReadQueryManagementFieldComponent;
  let fixture: ComponentFixture<ReadQueryManagementFieldComponent>;
  const caseId = '12345';
  let route: ActivatedRoute;
  const mockCaseView$ = new BehaviorSubject<any>({
    case_type: {
      jurisdiction: {
        id: 'CIVIL'
      }
    }
  });

  const mockSessionStorageService = jasmine.createSpyObj<SessionStorageService>('SessionStorageService', ['getItem']);
  const casesNotifier = {
    fetchAndRefresh: jasmine.createSpy('fetchAndRefresh').and.returnValue(of({})),
    caseView: mockCaseView$
  };

  const componentLauncherId = 'ComponentLauncher';
  const componentLauncher1CaseField: CaseField = {
    id: 'QueryManagement1',
    field_type: {
      id: componentLauncherId,
      type: componentLauncherId
    }
  } as CaseField;

  const mockRoute = {
    snapshot: {
      params: {
        cid: caseId
      },
      data: {
        case: {
          tabs: [
            {
              fields: [],
              id: 'QueryManagement2',
              label: 'Queries (writeable view)',
              order: 8,
              show_condition: null
            },
            {
              fields: [
                {
                  field_type: {
                    collection_field_type: null,
                    complex_fields: [],
                    fixed_list_items: [],
                    id: 'ComponentLauncher',
                    max: null,
                    min: null,
                    regular_expression: null,
                    type: 'ComponentLauncher'
                  },
                  id: 'QueryManagement1',
                  label: 'Query management component'
                },
                {
                  field_type: {
                    collection_field_type: null,
                    complex_fields: [],
                    fixed_list_items: [],
                    id: 'CaseQueriesCollection',
                    max: null,
                    min: null,
                    regular_expression: null,
                    type: 'Complex'
                  },
                  id: 'qmCaseQueriesCollection',
                  label: 'Query management case queries collection',
                  value: {
                    caseMessages: [{
                      id: '42ea7fd3-178c-4584-b48b-f1275bf1804f',
                      value: {
                        attachments: [],
                        body: 'testing by olu',
                        createdBy: '120b3665-0b8a-4e80-ace0-01d8d63c1005',
                        createdOn: '2024-08-27T15:44:50.700Z',
                        hearingDate: '2023-01-10',
                        id: null,
                        isHearingRelated: 'Yes',
                        name: 'Piran Sam',
                        parentId: 'ca',
                        subject: 'Review attached document'
                      }
                    }],
                    partyName: '',
                    roleOnCase: ''
                  }
                }

              ],
              id: 'QueryManagement1',
              label: 'Queries (read-only view)',
              order: 7,
              show_condition: null
            }
          ]
        }

      }
    }
  };
  let router: Router;

  const formGroup = {
    controls: {
      ['QueryManagement1']: {
        controls: {
          partyName: null,
          roleOnCase: null
        },
        caseField: {
          id: 'QueryManagement1',
          field_type: {
            id: 'ComponentLauncher',
            type: 'Complex'
          }
        }
      }
    },
    get: (controlName: string) => {
      return formGroup.controls[controlName];
    }
  } as unknown as FormGroup;

  const USER = {
    roles: [
      'caseworker'
    ]
  };

  beforeEach(waitForAsync(() => {
    mockSessionStorageService.getItem.and.returnValue(JSON.stringify(USER));
    casesNotifier.fetchAndRefresh.and.returnValue(of({}));

    TestBed.configureTestingModule({
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      declarations: [
        ReadQueryManagementFieldComponent,
        MockTranslatePipe
      ],
      imports: [RouterTestingModule.withRoutes([
        {
          path: '',
          component: DummyComponent
        },
        {
          path: `query-management/query/${caseId}/4/:dataid`,
          component: DummyComponent
        }
      ])],
      providers: [
        { provide: ActivatedRoute, useValue: mockRoute },
        { provide: SessionStorageService, useValue: mockSessionStorageService },
        { provide: CaseNotifier, useValue: casesNotifier },
        {
          provide: AbstractAppConfig,
          useValue: {
            getEnableServiceSpecificMultiFollowups: () => ['CIVIL', 'FAMILY']
          }
        }
      ]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ReadQueryManagementFieldComponent);
    component = fixture.componentInstance;
    component.caseField = componentLauncher1CaseField;
    component.formGroup = formGroup;
    router = TestBed.inject(Router);
    route = TestBed.inject(ActivatedRoute);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('should create component', () => {
    expect(component).toBeTruthy();
  });

  it('should hide query list and show query details', () => {
    component.setQuery(new QueryListItem());
    expect(component.showQueryList).toBeFalsy();
    expect(component.query).toEqual(new QueryListItem());
  });

  it('should show query list page when back link is clicked', () => {
    component.backToQueryListPage();
    expect(component.showQueryList).toEqual(true);
    expect(component.query).toBeNull();
  });

  describe('query is set', () => {
    beforeEach(() => {
      component.setQuery(new QueryListItem());
      fixture.detectChanges();
    });

    describe('follow-up button', () => {
      it('should not display if query has no children', () => {
        USER.roles.push(PUI_CASE_MANAGER);
        mockSessionStorageService.getItem.and.returnValue(JSON.stringify(USER));
        component.query.children = [];
        fixture.detectChanges();
        const followUpButton = fixture.nativeElement.querySelector('#ask-follow-up-question');
        expect(followUpButton).toBeFalsy();
      });

      it('should display and navigate to query details page on click', fakeAsync(() => {
        component.query.children = [new QueryListItem()];
        component.query.id = 'id-007';
        fixture.detectChanges();
        spyOn(router, 'navigate');
        const followUpButton = fixture.nativeElement.querySelector('#ask-follow-up-question');
        followUpButton.click();
        tick();
        expect(router.url).toBe(`/query-management/query/${caseId}/4/id-007`);
      }));
      it('should display and navigate to query details page on click 2', fakeAsync(() => {
        USER.roles.push(PUI_CASE_MANAGER);
        mockSessionStorageService.getItem.and.returnValue(JSON.stringify(USER));
        component.query.children = [new QueryListItem()];
        component.query.children[0].isClosed = 'No';
        component.query.id = 'id-007';
        component.messageType = component.respondToQuery;

        fixture.detectChanges();

        spyOn(router, 'navigate');

        const followUpButton =
          fixture.nativeElement.querySelector('#ask-follow-up-question-external');
        followUpButton.click();
        tick();

        expect(router.url).toBe(`/query-management/query/${caseId}/4/id-007`);
      }));
    });
  });

  describe('isInternalUser', () => {
    it('should return true if the user doesnt have pui-case-manager', () => {
      USER.roles.push(PUI_CASE_MANAGER);
      mockSessionStorageService.getItem.and.returnValue(JSON.stringify(USER));
      fixture.detectChanges();
      expect(component.isInternalUser()).toBeFalsy();
      USER.roles.pop();
    });

    it('should return true if the user doesnt have pui-case-manager', () => {
      USER.roles.push('Civil-Judge');
      mockSessionStorageService.getItem.and.returnValue(JSON.stringify(USER));
      fixture.detectChanges();
      expect(component.isInternalUser()).toBeFalsy();
    });
  });

  describe('isJudiciaryUser', () => {
    it('should return true if the user has a judge role', () => {
      USER.roles.push(RoleKeyword.JUDGE);
      mockSessionStorageService.getItem.and.returnValue(JSON.stringify(USER));
      fixture.detectChanges();
      expect(component.isJudiciaryUser()).toBeTruthy();
      USER.roles.pop();
    });

    it('should return false if the user does not have a judge role', () => {
      USER.roles = [];
      mockSessionStorageService.getItem.and.returnValue(JSON.stringify(USER));
      fixture.detectChanges();
      expect(component.isJudiciaryUser()).toBeFalsy();
    });
  });

  describe('getMessageType', () => {
    it('should return messageType of the last child if children exist', () => {
      const query = {
        messageType: 'QUERY',
        children: [
          { messageType: 'RESPOND' },
          { messageType: 'FOLLOWUP' }
        ]
      };
      const result = component.getMessageType(query);
      expect(result).toBe('FOLLOWUP');
    });

    it('should return messageType from query if children is empty', () => {
      const query = {
        messageType: 'QUERY',
        children: []
      };
      const result = component.getMessageType(query);
      expect(result).toBe('QUERY');
    });

    it('should return messageType from query if children is undefined', () => {
      const query = {
        messageType: 'QUERY'
      };
      const result = component.getMessageType(query);
      expect(result).toBe('QUERY');
    });

    it('should return undefined if query is null, undefined or malformed', () => {
      expect(component.getMessageType(null)).toBeUndefined();
      expect(component.getMessageType(undefined)).toBeUndefined();
      expect(component.getMessageType({})).toBeUndefined();
    });

    it('should return undefined if last child has no messageType', () => {
      const query = {
        messageType: 'QUERY',
        children: [
          { messageType: 'RESPOND' },
          {} // last child has no messageType
        ]
      };
      const result = component.getMessageType(query);
      expect(result).toBeUndefined();
    });

    it('should set currentJurisdictionId and isMultipleFollowUpEnabled correctly from notifier', () => {
      expect(component.currentJurisdictionId).toBe('CIVIL');
      expect(component.isMultipleFollowUpEnabled).toBeTruthy();
    });
  });

  describe('setQuery', () => {
    it('should set isQueryClosed to true if any child query is closed', () => {
      const closedChild = new QueryListItem();
      closedChild.isClosed = 'Yes';

      const openChild = new QueryListItem();
      openChild.isClosed = 'No';

      const parentQuery = new QueryListItem();
      parentQuery.children = [openChild, closedChild];

      component.setQuery(parentQuery);

      expect(component.isQueryClosed).toBeTruthy();
    });

    it('should set isQueryClosed to false if no children are closed', () => {
      const openChild1 = new QueryListItem();
      openChild1.isClosed = 'No';

      const openChild2 = new QueryListItem();
      openChild2.isClosed = 'No';

      const parentQuery = new QueryListItem();
      parentQuery.children = [openChild1, openChild2];

      component.setQuery(parentQuery);

      expect(component.isQueryClosed).toBeFalsy();
    });

    it('should set isQueryClosed to false if query has no children', () => {
      const parentQuery = new QueryListItem();
      parentQuery.children = [];

      component.setQuery(parentQuery);

      expect(component.isQueryClosed).toBeFalsy();
    });
  });
});
