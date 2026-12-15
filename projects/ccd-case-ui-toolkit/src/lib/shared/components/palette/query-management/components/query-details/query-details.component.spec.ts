import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { SessionStorageService } from '../../../../../services';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { By } from '@angular/platform-browser';
import { MockRpxTranslatePipe } from '../../../../../test/mock-rpx-translate.pipe';
import { PUI_CASE_MANAGER } from '../../../../../utils';
import { QueryItemResponseStatus } from '../../enums';
import { QueryCreateContext, QueryListItem } from '../../models';
import { QueryDetailsComponent } from './query-details.component';
import { AbstractAppConfig } from '../../../../../../app.config';
import { CaseNotifier } from '../../../../case-editor/services';
import { BehaviorSubject } from 'rxjs';

describe('QueryDetailsComponent', () => {
  let component: QueryDetailsComponent;
  let fixture: ComponentFixture<QueryDetailsComponent>;
  const mockSessionStorageService = jasmine.createSpyObj<SessionStorageService>('SessionStorageService', ['getItem']);

  const items = [
    {
      id: '222-222',
      subject: '',
      name: 'Name 2',
      body: 'Body 2',
      attachments: [],
      isHearingRelated: false,
      hearingDate: '',
      createdOn: new Date('2021-02-01'),
      createdBy: 'Person A',
      parentId: '111-111',
      children: []
    },
    {
      id: '333-333',
      subject: '',
      name: 'Name 3',
      body: 'Body 3',
      attachments: [],
      isHearingRelated: false,
      hearingDate: '',
      createdOn: new Date('2021-03-01'),
      createdBy: 'Person B',
      parentId: '111-111',
      children: []
    },
    {
      id: '444-444',
      subject: '',
      name: 'Name 4',
      body: 'Body 4',
      attachments: [],
      isHearingRelated: false,
      hearingDate: '',
      createdOn: new Date('2020-03-01'),
      createdBy: 'Person C',
      parentId: '222-222'
    },
    // lastSubmittedBy
    {
      id: '555-555',
      subject: '',
      name: 'Name 5',
      body: 'Body 5',
      attachments: [],
      isHearingRelated: false,
      hearingDate: '',
      createdOn: new Date('2023-06-01'),
      createdBy: 'Person D',
      parentId: '444-444'
    }
  ];

  const childrenItems = items.map((item) => {
    const listItem = new QueryListItem();
    Object.assign(listItem, item);
    return listItem;
  });

  const queryListItem = new QueryListItem();
  Object.assign(queryListItem, {
    id: '111-111',
    subject: 'Subject 1',
    name: 'Name 1',
    body: 'Body 1',
    attachments: [
      {
        _links: {
          self: {
            href: 'https://hmcts.internal/documents/111-111'
          },
          binary: {
            href: 'https://hmcts.internal/documents/111-111/binary'
          }
        },
        originalDocumentName: 'Document 1'
      }
    ],
    isHearingRelated: true,
    hearingDate: new Date('2023-06-29'),
    createdOn: new Date('2023-06-25'),
    createdBy: 'Person A',
    children: [
      {
        attachments: [
          {
            _links: {
              self: {
                href: 'https://hmcts.internal/documents/111-111'
              },
              binary: {
                href: 'https://hmcts.internal/documents/111-111/binary'
              }
            },
            originalDocumentName: 'Document 1'
          }
        ],
        body: 'wqqwwq',
        children: [],
        createdBy: 'b05ee329-2d86-4e8a-b3fb-732739ed0a86',
        createdOn: '2024-11-06T00:14:39.074Z',
        hearingDate: null,
        id: 'de95f8b1-961a-4d99-a487-77afb1ce4634',
        isHearingRelated: 'No',
        name: 'Name 1',
        parentId: '111-111',
        subject: 'tets'
      },
      {
        attachments: [
          {
            _links: {
              self: {
                href: 'https://hmcts.internal/documents/111-111'
              },
              binary: {
                href: 'https://hmcts.internal/documents/111-111/binary'
              }
            },
            originalDocumentName: 'Document 1'
          }
        ],
        body: 'wqqwwq',
        children: [],
        createdBy: 'b05ee329-',
        createdOn: '2024-11-06T00:14:39.074Z',
        hearingDate: null,
        id: 'de95f8b1',
        isHearingRelated: 'No',
        name: 'Name 1',
        parentId: '111-111',
        subject: 'tets'
      }
    ]
  });

  const USER = {
    roles: [
      'caseworker'
    ]
  };

  const snapshotActivatedRoute = {
    snapshot: {
      params: {
        qid: '123'
      }
    }
  };

  class MockCaseNotifier {
    public caseView = new BehaviorSubject({
      case_type: {
        jurisdiction: {
          id: 'CIVIL'
        }
      }
    });
  }

  beforeEach(async () => {
    mockSessionStorageService.getItem.and.returnValue(JSON.stringify(USER));
    await TestBed.configureTestingModule({
      declarations: [
        QueryDetailsComponent,
        MockRpxTranslatePipe
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        { provide: SessionStorageService, useValue: mockSessionStorageService },
        { provide: ActivatedRoute, useValue: snapshotActivatedRoute },
        {
          provide: AbstractAppConfig,
          useValue: {
            getEnableServiceSpecificMultiFollowups: () => ['CIVIL', 'FAMILY']
          }
        },
        { provide: CaseNotifier, useClass: MockCaseNotifier }
      ]
    })
      .compileComponents();
  });

  beforeEach(() => {
    queryListItem.isHmctsStaff = undefined;
    queryListItem.children.forEach((child) => child.isHmctsStaff = undefined);
    fixture = TestBed.createComponent(QueryDetailsComponent);
    component = fixture.componentInstance;
    component.query = queryListItem;
    component.ngOnInit();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit event on clcking back to query list', () => {
    spyOn(component.backClicked, 'emit');
    component.onBack();
    expect(component.backClicked.emit).toHaveBeenCalled();
  });

  it('should verify table column names for response', () => {
    const tables = fixture.debugElement.queryAll(By.css('.query-details-table'));
    const columnHeaders = tables[1].queryAll(By.css('.govuk-table__header'));
    expect(columnHeaders[0].nativeElement.textContent.trim()).toEqual('Last response date');
    expect(columnHeaders[1].nativeElement.textContent.trim()).toEqual('Caseworker name');
    expect(columnHeaders[2].nativeElement.textContent.trim()).toEqual('Response detail');
    expect(columnHeaders[3].nativeElement.textContent.trim()).toEqual('Attachments');
  });

  it('should verify table column names for follow-up', () => {
    const tables = fixture.debugElement.queryAll(By.css('.query-details-table'));
    const columnHeaders = tables[2].queryAll(By.css('.govuk-table__header'));
    expect(columnHeaders[0].nativeElement.textContent.trim()).toEqual('Last submission date');
    expect(columnHeaders[1].nativeElement.textContent.trim()).toEqual('Last submitted by');
    expect(columnHeaders[2].nativeElement.textContent.trim()).toEqual('Query detail');
    expect(columnHeaders[3].nativeElement.textContent.trim()).toEqual('Attachments');
  });

  it('should use the last submitter status for the HMCTS suffix', () => {
    component.query.isHmctsStaff = 'Yes';
    component.query.children[component.query.children.length - 1].isHmctsStaff = 'No';
    fixture.detectChanges();

    const detailsCells = fixture.debugElement.queryAll(By.css('.query-details-table'))[0].queryAll(By.css('.govuk-table__cell'));
    expect(detailsCells[0].nativeElement.textContent.replace(/\s+/g, ' ').trim()).toBe('Name 1 - HMCTS');
    expect(detailsCells[1].nativeElement.textContent.trim()).toBe('Name 1');
  });

  it('should add the HMCTS suffix to an HMCTS caseworker name', () => {
    spyOn(component, 'isInternalUser').and.returnValue(true);
    fixture.detectChanges();

    const responseCells = fixture.debugElement.queryAll(By.css('.query-details-table'))[1].queryAll(By.css('.govuk-table__cell'));
    expect(responseCells[1].nativeElement.textContent.replace(/\s+/g, ' ').trim()).toBe('Name 1 - HMCTS');
  });

  it('should show the HMCTS caseworker name to judiciary users', () => {
    spyOn(component, 'isInternalUser').and.returnValue(false);
    spyOn(component, 'isJudiciaryUser').and.returnValue(true);
    fixture.detectChanges();

    const responseTable = fixture.debugElement.queryAll(By.css('.query-details-table'))[1];
    expect(responseTable.nativeElement.textContent).toContain('Caseworker name');
    expect(responseTable.nativeElement.textContent.replace(/\s+/g, ' ')).toContain('Name 1 - HMCTS');
  });

  it('should show the professional submitter in the response to a staff-raised query', () => {
    spyOn(component, 'isInternalUser').and.returnValue(false);
    spyOn(component, 'isJudiciaryUser').and.returnValue(false);
    component.query.isHmctsStaff = 'Yes';
    const reply = component.query.children[0];
    reply.isHmctsStaff = 'No';
    reply.name = 'Professional User';
    fixture.detectChanges();

    const responseTable = fixture.debugElement.query(By.css('[aria-describedby="Response of the query"]'));
    const authorRow = responseTable.queryAll(By.css('tbody tr'))[1].nativeElement;
    expect(authorRow.querySelector('th').textContent.trim()).toBe('Submitted by');
    expect(authorRow.querySelector('td').textContent.trim()).toBe('Professional User');
  });

  it('should hide the caseworker name from professional users', () => {
    spyOn(component, 'isInternalUser').and.returnValue(false);
    spyOn(component, 'isJudiciaryUser').and.returnValue(false);
    fixture.detectChanges();

    const responseTable = fixture.debugElement.queryAll(By.css('.query-details-table'))[1];
    expect(responseTable.nativeElement.textContent).not.toContain('Caseworker name');
    expect(responseTable.nativeElement.textContent.replace(/\s+/g, ' ')).not.toContain('Name 1 - HMCTS');
  });

  it('should not add the HMCTS suffix to a professional users', () => {
    fixture.detectChanges();

    const followUpCells = fixture.debugElement.queryAll(By.css('.query-details-table'))[2].queryAll(By.css('.govuk-table__cell'));
    expect(followUpCells[1].nativeElement.textContent.replace(/\s+/g, ' ').trim()).toBe('Name 1');
  });

  it('should call toggleLinkVisibility when ngOnChanges is called', () => {
    spyOn(component, 'toggleLinkVisibility');
    component.ngOnChanges();
    expect(component.toggleLinkVisibility).toHaveBeenCalled();
  });

  it('should set showItem to true when user is navigated to follow up to a query', () => {
    component.toggleLinkVisibility();
    expect(component['queryItemId']).toBe('123');
    expect(component.showItem).toBe(true);
  });

  it('should set showItem to false when user is navigated to response to a query', () => {
    component['route'].snapshot.params.qid = '3';
    component.ngOnChanges();
    component.toggleLinkVisibility();
    expect(component.showItem).toBe(false);
  });

  describe('isInternalUser', () => {
    it('should return true if the user doesnt have pui-case-manager', () => {
      mockSessionStorageService.getItem.and.returnValue(JSON.stringify(USER));
      fixture.detectChanges();
      expect(component.isInternalUser()).toBeTruthy();
    });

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
  describe('hasRespondedToQuery', () => {
    beforeEach(() => {
      spyOn(component.hasResponded, 'emit'); // Spy on the EventEmitter
    });

    it('should emit true and return true if responseStatus is not AWAITING and user is a caseworker', () => {
      spyOn(component, 'isInternalUser').and.returnValue(true);
      component.queryResponseStatus = QueryItemResponseStatus.RESPONDED;
      const result = component.hasRespondedToQuery();

      expect(component.hasResponded.emit).toHaveBeenCalledWith(true);
      expect(result).toBeTruthy();
    });

    it('should emit false and return false if responseStatus is AWAITING and user is a caseworker', () => {
      spyOn(component, 'isInternalUser').and.returnValue(true);
      component.queryResponseStatus = QueryItemResponseStatus.AWAITING;

      const result = component.hasRespondedToQuery();

      expect(component.hasResponded.emit).toHaveBeenCalledWith(false);
      expect(result).toBeFalsy();
    });

    for (const isHmctsStaff of [undefined, 'No', 'Yes']) {
      for (const userType of ['internal', 'judiciary']) {
        it(`should ${isHmctsStaff === 'Yes' ? 'hide' : 'show'} an unanswered ${isHmctsStaff ?? 'legacy'} query for ${userType} users`, () => {
          spyOn(component, 'isInternalUser').and.returnValue(userType === 'internal');
          spyOn(component, 'isJudiciaryUser').and.returnValue(userType === 'judiciary');
          component.query = Object.assign(new QueryListItem(), { children: [], isHmctsStaff });
          component.queryResponseStatus = QueryItemResponseStatus.AWAITING;

          const result = component.hasRespondedToQuery();

          expect(result).toBe(isHmctsStaff === 'Yes');
          expect(component.hasResponded.emit).toHaveBeenCalledWith(isHmctsStaff === 'Yes');
        });
      }
    }

    it('should emit false and return false if responseStatus is not AWAITING but user is not a caseworker', () => {
      spyOn(component, 'isInternalUser').and.returnValue(false);
      spyOn(component, 'isJudiciaryUser').and.returnValue(false);
      component.queryResponseStatus = QueryItemResponseStatus.RESPONDED; // Not AWAITING, but user isn't a caseworker

      const result = component.hasRespondedToQuery();

      expect(component.hasResponded.emit).toHaveBeenCalledWith(false);
      expect(result).toBeFalsy();
    });

    it('should emit false and return false if queryResponseStatus is undefined', () => {
      spyOn(component, 'isInternalUser').and.returnValue(true);
      component.queryResponseStatus = undefined; // Undefined case

      const result = component.hasRespondedToQuery();

      expect(component.hasResponded.emit).toHaveBeenCalledWith(false);
      expect(result).toBeFalsy();
    });

    it('should emit true and return false when user is external and query is awaiting response', () => {
      component.queryResponseStatus = QueryItemResponseStatus.AWAITING;
      spyOn(component, 'isInternalUser').and.returnValue(false);
      spyOn(component, 'isJudiciaryUser').and.returnValue(false);

      const result = component.hasRespondedToQuery();

      expect(component.isInternalUser).toHaveBeenCalled();
      expect(component.hasResponded.emit).toHaveBeenCalledWith(true);
      expect(result).toBeFalsy();
    });

    it('should alternate reply access and dates for a staff-initiated query', () => {
      const isInternal = spyOn(component, 'isInternalUser').and.returnValue(false);
      const isJudiciary = spyOn(component, 'isJudiciaryUser').and.returnValue(false);
      const staffSubmissionDate = new Date('2026-12-01T10:00:00Z');
      const professionalReplyDate = new Date('2026-12-01T11:00:00Z');
      const staffReplyDate = new Date('2026-12-01T12:00:00Z');
      const nextProfessionalReplyDate = new Date('2026-12-01T13:00:00Z');
      const query = Object.assign(new QueryListItem(), {
        isHmctsStaff: 'Yes', createdOn: staffSubmissionDate, messageType: QueryCreateContext.FOLLOWUP
      });
      component.query = query;

      expect(query.responseStatus).toBe('Awaiting Response');
      expect(query.lastSubmittedDate).toEqual(staffSubmissionDate);
      expect(query.lastResponseDate).toBeNull();
      expect(component.hasRespondedToQuery()).toBeFalse();

      query.children.push(Object.assign(new QueryListItem(), {
        isHmctsStaff: 'No', createdOn: professionalReplyDate, messageType: QueryCreateContext.FOLLOWUP
      }));
      expect(query.responseStatus).toBe('Responded');
      expect(query.lastSubmittedDate).toEqual(staffSubmissionDate);
      expect(query.lastResponseDate).toEqual(professionalReplyDate);
      expect(component.hasRespondedToQuery()).toBeTrue();
      isInternal.and.returnValue(true);
      expect(component.hasRespondedToQuery()).toBeFalse();

      query.children.push(Object.assign(new QueryListItem(), {
        isHmctsStaff: 'Yes', createdOn: staffReplyDate, messageType: QueryCreateContext.RESPOND
      }));
      expect(query.responseStatus).toBe('Awaiting Response');
      expect(query.lastSubmittedDate).toEqual(staffReplyDate);
      expect(query.lastResponseDate).toEqual(professionalReplyDate);
      expect(component.hasRespondedToQuery()).toBeTrue();
      isInternal.and.returnValue(false);
      expect(component.hasRespondedToQuery()).toBeFalse();

      query.children.push(Object.assign(new QueryListItem(), {
        isHmctsStaff: 'No', createdOn: nextProfessionalReplyDate, messageType: QueryCreateContext.FOLLOWUP
      }));
      isJudiciary.and.returnValue(true);
      expect(query.responseStatus).toBe('Responded');
      expect(query.lastSubmittedDate).toEqual(staffReplyDate);
      expect(query.lastResponseDate).toEqual(nextProfessionalReplyDate);
      expect(component.hasRespondedToQuery()).toBeFalse();
    });

    it('should treat a judiciary user as an HMCTS user', () => {
      component.queryResponseStatus = QueryItemResponseStatus.RESPONDED;
      spyOn(component, 'isInternalUser').and.returnValue(false);
      spyOn(component, 'isJudiciaryUser').and.returnValue(true);

      const result = component.hasRespondedToQuery();

      expect(component.hasResponded.emit).toHaveBeenCalledWith(true);
      expect(result).toBeTrue();
    });

    it('should emit true and return true when queryResponseStatus is CLOSED', () => {
      component.queryResponseStatus = QueryItemResponseStatus.CLOSED;

      const result = component.hasRespondedToQuery();

      expect(component.hasResponded.emit).toHaveBeenCalledWith(true);
      expect(result).toBeTruthy();
    });

    it('should emit false and return false if last child is FOLLOWUP and multiple follow-up is enabled', () => {
      spyOn(component, 'isInternalUser').and.returnValue(true);
      component.queryResponseStatus = QueryItemResponseStatus.AWAITING;

      // Add a FOLLOWUP message as last child
      component.query.children = [
        ...component.query.children,
        Object.assign(new QueryListItem(), {
          ...component.query.children[0],
          messageType: 'FOLLOWUP'
        })
      ];

      const result = component.hasRespondedToQuery();

      expect(component.hasResponded.emit).toHaveBeenCalledWith(false);
      expect(result).toBeFalsy();
    });

    it('should emit false and return false if last child is RESPOND message', () => {
      spyOn(component, 'isInternalUser').and.returnValue(true);
      component.queryResponseStatus = QueryItemResponseStatus.AWAITING;

      component.query.children = [
        ...component.query.children,
        Object.assign(new QueryListItem(), {
          ...component.query.children[0],
          messageType: 'RESPOND'
        })
      ];

      const result = component.hasRespondedToQuery();

      expect(component.hasResponded.emit).toHaveBeenCalledWith(false);
      expect(result).toBeFalsy();
    });
    it('should fallback to internal user check if no FOLLOWUP or RESPOND in children', () => {
      spyOn(component, 'isInternalUser').and.returnValue(true);
      component.queryResponseStatus = QueryItemResponseStatus.RESPONDED;

      component.query.children = [
        Object.assign(new QueryListItem(), {
          ...component.query.children[0],
          messageType: undefined
        })
      ];

      const result = component.hasRespondedToQuery();

      expect(component.isInternalUser).toHaveBeenCalled();
      expect(component.hasResponded.emit).toHaveBeenCalledWith(true);
      expect(result).toBe(true);
    });

    it('should treat multi-follow-up as disabled if config returns empty list', () => {
      // Override config manually for this test
      component['abstractConfig'].getEnableServiceSpecificMultiFollowups = () => [];

      component.queryResponseStatus = QueryItemResponseStatus.AWAITING;
      component.query.children = [
        Object.assign(new QueryListItem(), {
          messageType: 'FOLLOWUP'
        })
      ];

      spyOn(component, 'isInternalUser').and.returnValue(false);
      spyOn(component, 'isJudiciaryUser').and.returnValue(false);

      const result = component.hasRespondedToQuery();
      expect(result).toBeFalsy();
      expect(component.hasResponded.emit).toHaveBeenCalledWith(true);
      expect(component.currentJurisdictionId).toBe('CIVIL');
      expect(component.isMultipleFollowUpEnabled).toBeTruthy();
    });

    it('should return false if last child is FOLLOWUP and jurisdiction is not enabled', () => {
      component.query.children.push(
        Object.assign(new QueryListItem(), {
          messageType: 'FOLLOWUP'
        })
      );

      ((component['caseNotifier'] as unknown) as MockCaseNotifier).caseView.next({
        case_type: {
          jurisdiction: {
            id: 'IMMIGRATION'
          }
        }
      });

      spyOn(component, 'isInternalUser').and.returnValue(true);
      component.queryResponseStatus = QueryItemResponseStatus.AWAITING;

      const result = component.hasRespondedToQuery();

      expect(result).toBeDefined();
      expect(component.hasResponded.emit).toHaveBeenCalledWith(false);
    });
  });
});
