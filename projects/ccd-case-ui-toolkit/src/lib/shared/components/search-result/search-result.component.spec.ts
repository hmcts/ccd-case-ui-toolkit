import { Component, DebugElement, Input, NO_ERRORS_SCHEMA, SimpleChange } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { FormGroup } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { RouterTestingModule } from '@angular/router/testing';
import { MockComponent } from 'ng2-mock-component';
import { PaginatePipe, PaginationService } from 'ngx-pagination';
import { AbstractAppConfig as AppConfig } from '../../../app.config';
import { PlaceholderService } from '../../directives';
import {
  CaseState,
  CaseType,
  DRAFT_PREFIX,
  Jurisdiction,
  PaginationMetadata,
  SearchResultView,
  SearchResultViewColumn,
  SearchResultViewItem,
  SortOrder
} from '../../domain';
import { CaseReferencePipe, SortSearchResultPipe } from '../../pipes';
import { ActivityService, ActivitySocketService, BrowserService, FieldsUtils, SearchResultViewItemComparatorFactory, SessionStorageService } from '../../services';
import { MockRpxTranslatePipe } from '../../test/mock-rpx-translate.pipe';
import { SearchResultComponent } from './search-result.component';
import createSpyObj = jasmine.createSpyObj;
import { MODES } from '../../services/activity/utils';
import { BehaviorSubject, of, Subject } from 'rxjs';

@Component({
  selector: 'ccd-field-read',
  template: `{{caseField.value}}`,
  standalone: false
})
class FieldReadComponent {
  @Input()
  public caseField: string;
}

describe('SearchResultComponent', () => {
  describe('with results', () => {
    const JURISDICTION: Jurisdiction = {
      id: 'TEST',
      name: 'Test',
      description: 'Test Jurisdiction',
      caseTypes: []
    };
    const CASE_TYPE: CaseType = {
      id: 'TEST_CASE_TYPE',
      name: 'Test Case Type',
      description: 'A test Case Type',
      states: [],
      events: [],
      case_fields: [],
      jurisdiction: JURISDICTION
    };
    const CASE_STATE: CaseState = {
      id: 'TEST_STATE',
      name: 'Test Case State',
      description: 'A test Case State'
    };
    const PAGINATION_METADATA: PaginationMetadata = {
      totalResultsCount: 3,
      totalPagesCount: 1
    };
    const METADATA_FIELDS: string[] = ['state'];
    const RESULT_VIEW: SearchResultView = {
      columns: [
        {
          case_field_id: 'PersonFirstName',
          case_field_type: {
            id: 'Text',
            type: 'Text'
          },
          label: 'First name',
          order: 2
        },
        {
          case_field_id: 'PersonLastName',
          case_field_type: {
            id: 'Text',
            type: 'Text'
          },
          label: 'Last name',
          order: 1
        },
        {
          case_field_id: 'PersonAddress',
          case_field_type: {
            id: 'Text',
            type: 'Complex'
          },
          label: 'Address',
          order: 1
        }
      ],
      results: [
        {
          case_id: 'DRAFT190',
          case_fields: {
            PersonFirstName: 'Jason',
            PersonLastName: 'Smith',
            PersonAddress: 'Blackheath, Granville Park, Lewisham, England, SE13 7DW',
            OrganisationPolicyField: {
              Organisation: {
                OrganisationID: 'ZS1AFP7',
                OrganisationName: 'Rollins Slater Associates'
              },
              OrgPolicyReference: 'Travis and Arnold Inc',
              OrgPolicyCaseAssignedRole: '[PETSOLICITOR]'
            }
          },
          supplementary_data: {
            orgs_assigned_users: { '9QV1DT1': 3 }
          }
        },
        {
          case_id: '0000000000000000',
          case_fields: {
            PersonFirstName: 'Janet',
            PersonLastName: 'Parker',
            PersonAddress: '123, Fake Street, Hexton, England, HX08 UTG',
            OrganisationPolicyField: {
              Organisation: {
                OrganisationID: 'ZS1AFP7',
                OrganisationName: 'Rollins Slater Associates'
              },
              OrgPolicyReference: 'Travis and Arnold Inc',
              OrgPolicyCaseAssignedRole: '[PETSOLICITOR]'
            }
          },
          supplementary_data: {
            orgs_assigned_users: { '9QV1DT1': 3 }
          }
        },
        {
          case_id: '0000000000000001',
          case_fields: {
            PersonFirstName: 'Steve',
            PersonLastName: 'Jobs',
            PersonAddress: '1 Infinite Loop, Cupertino, California, USA, CA 95014'
          },
          supplementary_data: {
            orgs_assigned_users: { '9QV1DT1': 3 }
          }
        },
        {
          case_id: '0000000000000002',
          case_fields: {
            PersonFirstName: 'Bill',
            PersonAddress: 'Thames Valley Park, Sonning, Reading, England, RG6 1WA'
          },
          supplementary_data: {
            orgs_assigned_users: { '9QV1DT1': 3 }
          }
        }
      ],
      hasDrafts: () => false
    };

    const switchMap = {
      switchMap: () => ({
        retryWhen: () => ({
          subscribe: () => ({})
        })
      })
    };

    let fixture: ComponentFixture<SearchResultComponent>;
    let component: SearchResultComponent;
    let de: DebugElement;
    let activityService: any;
    let searchHandler;
    let appConfig: any;
    let activitySocketService: any;
    const caseReferencePipe = new CaseReferencePipe();
    const caseActivityComponent: any = MockComponent({
      selector: 'ccd-activity',
      inputs: ['caseId', 'displayMode']
    });

    beforeEach(waitForAsync(() => {
         activityService = {
          mode: MODES.polling,
          modeSubject: new BehaviorSubject<string>(MODES.polling),
          isEnabled: true,
          postViewActivity: jasmine.createSpy('postViewActivity').and.returnValue(of()),
          errorSource: new Subject<any>()
        };

      searchHandler = createSpyObj('searchHandler', ['applyFilters', 'navigateToCase']);

      appConfig = createSpyObj('appConfig', ['getPaginationPageSize']);
      appConfig.getPaginationPageSize.and.returnValue(25);

      activitySocketService = {
        watching: [],
        isEnabled: true,
        connected: new BehaviorSubject<boolean>(true),
        watchCases: jasmine.createSpy('watchCases'),
        stopAllCase: jasmine.createSpy('stopAllCase')
      };

      TestBed
        .configureTestingModule({
          imports: [
            RouterTestingModule,
            caseActivityComponent
          ],
          declarations: [
            FieldReadComponent,
            SearchResultComponent,
            SortSearchResultPipe,
            CaseReferencePipe,

            // Mocks
            MockRpxTranslatePipe,
            PaginatePipe
          ],
          schemas: [NO_ERRORS_SCHEMA],
          providers: [
            PlaceholderService,
            FieldsUtils,
            SearchResultViewItemComparatorFactory,
            { provide: ActivityService, useValue: activityService },
            PaginationService,
            { provide: AppConfig, useValue: appConfig },
            { provide: CaseReferencePipe, useValue: caseReferencePipe },
            BrowserService,
            SessionStorageService,
            { provide: ActivitySocketService, useValue: activitySocketService },
          ]
        })
        .compileComponents();

      fixture = TestBed.createComponent(SearchResultComponent);
      component = fixture.componentInstance;

      component.changePage.subscribe(searchHandler.applyFilters);
      component.caseLinkUrlTemplate = '/case/jurisdiction_id/caseType_id/case_id';
      component.jurisdiction = JURISDICTION;
      component.caseType = CASE_TYPE;
      component.resultView = RESULT_VIEW;
      component.caseState = CASE_STATE;
      component.paginationMetadata = PAGINATION_METADATA;
      component.paginationLimitEnforced = false;
      component.caseFilterFG = new FormGroup({});
      component.metadataFields = METADATA_FIELDS;
      component.ngOnChanges({
        resultView: new SimpleChange(null, RESULT_VIEW, true),
        consumerSortingEnabled: new SimpleChange(null, false, true)
      });

      de = fixture.debugElement;
      fixture.detectChanges();
    }));

    it('should render pagination header', () => {
      const pagination = de.query(By.css('div.pagination-top'));
      expect(pagination).toBeTruthy();
      expect(pagination.nativeElement.textContent.trim()).toBe('Showing 1 to 4 of 4 results');
    });

    it('should render a table <thead> and <tbody>', () => {
      const table = de.query(By.css('div>table'));
      expect(table.nativeElement.tagName).toBe('TABLE');
      expect(table.children.length).toBe(3);
      const thead = de.query(By.css('div>table>thead'));
      expect(thead.nativeElement.tagName).toBe('THEAD');
      expect(thead.children.length).toBe(1);
      const tbody = de.query(By.css('div>table>tbody'));
      expect(tbody.nativeElement.tagName).toBe('TBODY');
    });

    it('should render pagination controls if results and metadata not empty', () => {
      const pagination = de.queryAll(By.css('ccd-pagination'));
      expect(pagination.length).toBeTruthy();
    });

    it('should not render the pagination limit warning ', () => {
      const paginationLimitWarning = de.query(By.css('div.pagination-limit-warning'));
      expect(paginationLimitWarning).toBeFalsy();
    });

    it('should render the pagination limit warning ', () => {
      component.paginationMetadata = {
        totalResultsCount: 10100,
        totalPagesCount: 500
      };

      expect(component.resultTotal).toBe(10000);
    });

    it('should render columns based on SearchResultView', () => {
      const headRow = de.query(By.css('div>table>thead>tr'));
      // added +1 for case activity column
      expect(headRow.children.length).toBe(RESULT_VIEW.columns.length + 1);
      RESULT_VIEW.columns.forEach(col => {
        expect(headRow.children.some(c => c.nativeElement.textContent.trim().startsWith(col.label)))
          .toBeTruthy(`Could not find header ${col.label}`);
      });
    });

    (['Text', 'Number', 'Date', 'DateTime', 'Complex', 'Label', 'FixedList'] as const).forEach((fieldType) => {
      it(`should translate the heading for a ${fieldType} column without changing case values`, () => {
        spyOn(MockRpxTranslatePipe.prototype, 'transform').and.callFake((value) =>
          value === 'First name' ? 'Enw cyntaf' : value);
        component.resultView.columns = component.resultView.columns.map((col) => ({
          ...col,
          case_field_type: col.case_field_id === 'PersonFirstName' ? { id: fieldType, type: fieldType } : col.case_field_type
        }));

        fixture.detectChanges();

        const headings = de.queryAll(By.css('.search-result-column-label')).map((header) => header.nativeElement.textContent.trim());
        expect(headings).toContain('Enw cyntaf');
        expect(headings).toContain('Last name');
        expect(de.query(By.css('tbody')).nativeElement.textContent).toContain('Jason');
      });
    });

    it('should render columns based on SearchResultView without activity column when disabled', () => {
      activityService = fixture.debugElement.injector.get(ActivityService);
      activityService.isEnabled = false;
      fixture.detectChanges();

      const headRow = de.query(By.css('div>table>thead>tr'));

      expect(headRow.children.length).toBe(RESULT_VIEW.columns.length);
    });

    it('should display case reference with hyphens', () => {
      const caseReference = de.query(By.css('div>table>tbody tr:nth-child(4) td:nth-child(1) a'));
      expect(caseReference.nativeElement.textContent.trim()).toBe('0000-0000-0000-0002');
    });

    it('should sort columns with higher order last', () => {
      const lastHeader = de.query(By.css('div>table>thead>tr th:nth-child(3)')).nativeElement.textContent.trim();
      expect(lastHeader.startsWith(RESULT_VIEW.columns[2].label)).toBe(true);

      const lastValue = de.query(By.css('div>table>tbody tr:nth-child(1) td:nth-child(3)')).nativeElement.textContent.trim();
      expect(lastValue.startsWith(RESULT_VIEW.results[0].case_fields['PersonFirstName'])).toBe(true);
    });

    it('should keep order of columns with same order', () => {
      const lastHeader = de.query(By.css('div>table>thead>tr th:nth-child(2)')).nativeElement.textContent.trim();
      expect(lastHeader.startsWith(RESULT_VIEW.columns[1].label)).toBe(true);
         
      const lastValue = de.query(By.css('div>table>tbody tr:nth-child(2) td:nth-child(1)')).nativeElement.textContent.trim();
      expect(lastValue.startsWith(RESULT_VIEW.results[1].case_fields['PersonLastName'])).toBe(true);
    });

    it('should render one row for each SearchResultViewItem', () => {
      const tbody = de.query(By.css('div>table>tbody'));
      expect(tbody.children.length).toEqual(RESULT_VIEW.results.length);
    });

    it('should render required columns for each SearchResultViewItem row', () => {
      const firstRow = de.query(By.css('div>table>tbody tr:nth-child(1)'));
      // added +1 for case activity column
      expect(firstRow.children.length).toBe(RESULT_VIEW.columns.length + 1);
      // draft
      const firstRowFirstCol = de.query(By.css('div>table>tbody tr:nth-child(1) td:nth-child(1) a'));

      expect(firstRowFirstCol.nativeElement.textContent.trim()).toBe(DRAFT_PREFIX);

      const firstRowComponent = firstRow.children.slice(1, 3);
      const firstRowResult = RESULT_VIEW.results[0];
      expect(firstRowComponent[1].children[0].children[0].componentInstance.caseField.value).toEqual(firstRowResult
        .case_fields['PersonFirstName']);
      expect(firstRowComponent[0].children[0].children[0].componentInstance.caseField.value).toEqual(firstRowResult
        .case_fields['PersonAddress']);
      const secondRow = de.query(By.css('div>table>tbody tr:nth-child(2)'));
      const secondResult = RESULT_VIEW.results[1];

      // case
      const secondRowFirstCol = de.query(By.css('div>table>tbody tr:nth-child(2) td:nth-child(1) a'));
      expect(secondRowFirstCol.nativeElement.textContent.trim()).toBe(secondResult.case_fields['PersonLastName']);

      const secondRowComponent = secondRow.children.slice(1, 3);
      const secondRowResult = RESULT_VIEW.results[1];

      expect(secondRowComponent[0].children[0].children[0].componentInstance.caseField.value).toEqual(secondRowResult
        .case_fields['PersonAddress']);
      expect(secondRowComponent[1].children[0].children[0].componentInstance.caseField.value).toEqual(secondRowResult
        .case_fields['PersonFirstName']);
    });

    it('should render an case activity column with header', () => {
      const headRow = de.query(By.css('div>table>thead>tr th:nth-child(4)'));
      expect(headRow.nativeElement.textContent).not.toBeNull();
    });

    it('should not render an case activity column when activity is disabled', () => {
      activityService = fixture.debugElement.injector.get(ActivityService);
      activityService.isEnabled = false;
      fixture.detectChanges();

      const headRow = de.query(By.css('div>table>thead>tr th:nth-child(5)'));
      expect(headRow).toBeNull();
    });

    it('should not display error message when results present', () => {
      const error = de.query(By.css('div.notification'));
      expect(error).toBeFalsy();
    });

    it('should emit correct page if go to page triggered', () => {
      component.goToPage(2);

      const selected = {
        init: false,
        jurisdiction: JURISDICTION,
        caseType: CASE_TYPE,
        caseState: CASE_STATE,
        formGroup: jasmine.any(Object),
        metadataFields: METADATA_FIELDS,
        page: 2
      };

      expect(component.selected.page).toBe(2);
      expect(searchHandler.applyFilters).toHaveBeenCalledWith({
        selected,
        queryParams: { jurisdiction: selected.jurisdiction.id, 'case-type': selected.caseType.id, 'case-state': selected.caseState.id }
      });
    });

    it('should preserve all selected case states when changing page', () => {
      const secondState = { id: 'Submitted', name: 'Submitted', description: '' } as CaseState;
      component.caseState = [CASE_STATE, secondState];

      component.goToPage(3);

      expect(searchHandler.applyFilters).toHaveBeenCalledWith(jasmine.objectContaining({
        selected: jasmine.objectContaining({ caseState: [CASE_STATE, secondState] }),
        queryParams: jasmine.objectContaining({ 'case-state': `${CASE_STATE.id},${secondState.id}` }),
      }));
    });

    it('should replace the caseLink url placeholders with a valid data', () => {
      const id = 'ID001';
      const url = component.prepareCaseLinkUrl(id);
      expect(url).toBe(`/case/${JURISDICTION.id}/${CASE_TYPE.id}/${id}`);
    });

    it('should select correct page if new page triggered from outside', () => {
      component.ngOnChanges({ page: new SimpleChange(null, 5, true) });
      fixture.detectChanges();

      expect(component.selected.page).toBe(5);
    });

    it('should calculate correct values for first, last and total number of results', () => {
      component.draftsCount = 4;
      component.paginationMetadata = {
        totalResultsCount: 105,
        totalPagesCount: 5
      };
      component.ngOnChanges({ page: new SimpleChange(null, 5, true) });
      fixture.detectChanges();

      const firstResult = component.getFirstResult();
      const lastResult = component.getLastResult();
      const totalResults = component.getTotalResults();

      expect(firstResult).toBe(105);
      expect(lastResult).toBe(108);
      expect(totalResults).toBe(109);
    });

    it('should render case reference value in first column with hyperlink if not draft and first column field value is null', () => {
      const fourthRowFirstCol = de.query(By.css('div>table>tbody tr:nth-child(4) td:nth-child(1) a'));
      expect(fourthRowFirstCol.nativeElement.textContent.trim()).toBe(new CaseReferencePipe().transform(RESULT_VIEW.results[3].case_id));
    });

    it('should render DRAFT value in first column with hyperlink if case_id is DRAFT prefixed even if first column not null', () => {
      const firstRowFirstCol = de.query(By.css('div>table>tbody tr:nth-child(1) td:nth-child(1) a'));
      expect(firstRowFirstCol.nativeElement.textContent.trim()).toBe(DRAFT_PREFIX);
    });

    it('should de select the cases', () => {
      component.clearSelection();
      expect(component.selectedCases.length).toEqual(0);
    });

    it('can be shared', () => {
      const caseView = {
        case_id: 'C111111',
        case_fields: {
          OrganisationPolicyField: {
            Organisation: {
              OrganisationID: 'ZS1AFP7',
              OrganisationName: 'Rollins Slater Associates'
            },
            OrgPolicyReference: 'Travis and Arnold Inc',
            OrgPolicyCaseAssignedRole: '[PETSOLICITOR]'
          }
        },
        supplementary_data: {
          orgs_assigned_users: { '9QV1DT1': 3 }
        },
      };
      expect(component.canBeShared(caseView)).toEqual(true);
    });

    it('can not be shared', () => {
      const caseView = {
        case_id: 'C111111',
        case_fields: {
        },
        supplementary_data: null
      };
      expect(component.canBeShared(caseView)).toBeFalsy();
    });

    it('can any be shared', () => {
      component.resultView.results = [{
        case_id: '1',
        case_fields: {
          OrganisationPolicyField: {
            Organisation: {
              OrganisationID: 'ZS1AFP7',
              OrganisationName: 'Rollins Slater Associates'
            },
            OrgPolicyReference: 'Travis and Arnold Inc',
            OrgPolicyCaseAssignedRole: '[PETSOLICITOR]'
          }
        },
        supplementary_data: {
          orgs_assigned_users: { '9QV1DT1': 3 }
        },
      }];
      expect(component.canAnyBeShared()).toEqual(true);
    });

    it('check if case is selected', () => {
      component.selectedCases = [{
        case_id: '1',
        case_fields: null
      }, {
        case_id: '2',
        case_fields: null
      }];

      const tempCaseItem: SearchResultViewItem = {
        case_id: '1',
        case_fields: null,
        supplementary_data: {
          orgs_assigned_users: { '9QV1DT1': 3 }
        }
      };
      expect(component.isSelected(tempCaseItem)).toBeTruthy();
    });

    it('check if case is not selected', () => {
      component.selectedCases = [{
        case_id: '1',
        case_fields: null
      }, {
        case_id: '2',
        case_fields: null
      }];

      const tempCaseItem: SearchResultViewItem = {
        case_id: '3',
        case_fields: null,
        supplementary_data: null
      };
      expect(component.isSelected(tempCaseItem)).toBeFalsy();
    });

    it('select all cases is enabled', () => {
      component.selectedCases = [{
        case_id: 'DRAFT190',
        case_fields: {
          PersonFirstName: 'Jason',
          PersonLastName: 'Smith',
          PersonAddress: 'Blackheath, Granville Park, Lewisham, England, SE13 7DW',
          OrganisationPolicyField: {
            Organisation: {
              OrganisationID: 'ZS1AFP7',
              OrganisationName: 'Rollins Slater Associates'
            },
            OrgPolicyReference: 'Travis and Arnold Inc',
            OrgPolicyCaseAssignedRole: '[PETSOLICITOR]'
          }
        },
        supplementary_data: {
          orgs_assigned_users: { '9QV1DT1': 3 }
        }
      }];
      const tempCaseItem: SearchResultViewItem = {
        case_id: 'DRAFT190',
        case_fields: {
          PersonFirstName: 'Jason',
          PersonLastName: 'Smith',
          PersonAddress: 'Blackheath, Granville Park, Lewisham, England, SE13 7DW',
          OrganisationPolicyField: {
            Organisation: {
              OrganisationID: 'ZS1AFP7',
              OrganisationName: 'Rollins Slater Associates'
            },
            OrgPolicyReference: 'Travis and Arnold Inc',
            OrgPolicyCaseAssignedRole: '[PETSOLICITOR]'
          }
        },
        supplementary_data: {
          orgs_assigned_users: { '9QV1DT1': 3 }
        }
      };
      expect(component.isSelected(tempCaseItem)).toBeTruthy();
      expect(component.allOnPageSelected()).toBeFalsy();
      component.selectAll();
      expect(component.allOnPageSelected()).toBeTruthy();
      expect(component.selectedCases.length).toEqual(4);
    });

    it('should return false for allOnPageSelected if no cases selected', () => {
      component.selectedCases = [];
      expect(component.allOnPageSelected()).toBeFalsy();
    });

    it('should be able to unselect all', () => {
      component.selectedCases = [
        {
          case_id: 'DRAFT190',
          case_fields: {
            PersonFirstName: 'Jason',
            PersonLastName: 'Smith',
            PersonAddress: 'Blackheath, Granville Park, Lewisham, England, SE13 7DW',
            OrganisationPolicyField: {
              Organisation: {
                OrganisationID: 'ZS1AFP7',
                OrganisationName: 'Rollins Slater Associates'
              },
              OrgPolicyReference: 'Travis and Arnold Inc',
              OrgPolicyCaseAssignedRole: '[PETSOLICITOR]'
            }
          },
          supplementary_data: {
            orgs_assigned_users: { '9QV1DT1': 3 }
          }
        },
        {
          case_id: '0000000000000000',
          case_fields: {
            PersonFirstName: 'Janet',
            PersonLastName: 'Parker',
            PersonAddress: '123, Fake Street, Hexton, England, HX08 UTG',
            OrganisationPolicyField: {
              Organisation: {
                OrganisationID: 'ZS1AFP7',
                OrganisationName: 'Rollins Slater Associates'
              },
              OrgPolicyReference: 'Travis and Arnold Inc',
              OrgPolicyCaseAssignedRole: '[PETSOLICITOR]'
            }
          },
          supplementary_data: {
            orgs_assigned_users: { '9QV1DT1': 3 }
          }
        },
        {
          case_id: '0000000000000001',
          case_fields: {
            PersonFirstName: 'Steve',
            PersonLastName: 'Jobs',
            PersonAddress: '1 Infinite Loop, Cupertino, California, USA, CA 95014'
          },
          supplementary_data: {
            orgs_assigned_users: { '9QV1DT1': 3 }
          }
        },
        {
          case_id: '0000000000000002',
          case_fields: {
            PersonFirstName: 'Bill',
            PersonAddress: 'Thames Valley Park, Sonning, Reading, England, RG6 1WA',
            OrganisationPolicyField: {
              Organisation: {
                OrganisationID: 'ZS1AFP7',
                OrganisationName: 'Rollins Slater Associates'
              },
              OrgPolicyReference: 'Travis and Arnold Inc',
              OrgPolicyCaseAssignedRole: '[PETSOLICITOR]'
            }
          },
          supplementary_data: {
            orgs_assigned_users: { '9QV1DT1': 3 }
          }
        }
      ];
      component.selectAll();
      expect(component.selectedCases.length).toEqual(0);
    });

    it('should be able to select a case', () => {
      const aSelectedCase = {
        case_id: '0000000000000002',
        case_fields: {
          PersonFirstName: 'Bill',
          PersonAddress: 'Thames Valley Park, Sonning, Reading, England, RG6 1WA',
          OrganisationPolicyField: {
            Organisation: {
              OrganisationID: 'ZS1AFP7',
              OrganisationName: 'Rollins Slater Associates'
            },
            OrgPolicyReference: 'Travis and Arnold Inc',
            OrgPolicyCaseAssignedRole: '[PETSOLICITOR]'
          }
        },
        supplementary_data: {
          orgs_assigned_users: { '9QV1DT1': 3 }
        }
      };
      component.changeSelection(aSelectedCase);
      expect(component.selectedCases.length).toEqual(1);
    });

    it('should be able to unselect a case', () => {
      component.selectedCases = [
        {
          case_id: 'DRAFT190',
          case_fields: {
            PersonFirstName: 'Jason',
            PersonLastName: 'Smith',
            PersonAddress: 'Blackheath, Granville Park, Lewisham, England, SE13 7DW',
            OrganisationPolicyField: {
              Organisation: {
                OrganisationID: 'ZS1AFP7',
                OrganisationName: 'Rollins Slater Associates'
              },
              OrgPolicyReference: 'Travis and Arnold Inc',
              OrgPolicyCaseAssignedRole: '[PETSOLICITOR]'
            }
          }
        },
        {
          case_id: '0000000000000000',
          case_fields: {
            PersonFirstName: 'Janet',
            PersonLastName: 'Parker',
            PersonAddress: '123, Fake Street, Hexton, England, HX08 UTG'
          }
        },
        {
          case_id: '0000000000000001',
          case_fields: {
            PersonFirstName: 'Steve',
            PersonLastName: 'Jobs',
            PersonAddress: '1 Infinite Loop, Cupertino, California, USA, CA 95014'
          }
        },
        {
          case_id: '0000000000000002',
          case_fields: {
            PersonFirstName: 'Bill',
            PersonAddress: 'Thames Valley Park, Sonning, Reading, England, RG6 1WA'
          }
        }
      ];
      const aSelectedCase = {
        case_id: '0000000000000002',
        case_fields: {
          PersonFirstName: 'Bill',
          PersonAddress: 'Thames Valley Park, Sonning, Reading, England, RG6 1WA'
        }
      };
      component.changeSelection(aSelectedCase);
      expect(component.selectedCases.length).toEqual(3);
    });

    it('should preselect cases', () => {
      component.preSelectedCases = [{
        case_id: '0000000000000001',
        case_fields: {
          PersonFirstName: 'Steve',
          PersonLastName: 'Jobs',
          PersonAddress: '1 Infinite Loop, Cupertino, California, USA, CA 95014'
        }
      },
      {
        case_id: '0000000000000002',
        case_fields: {
          PersonFirstName: 'Bill',
          PersonAddress: 'Thames Valley Park, Sonning, Reading, England, RG6 1WA'
        }
      }];
      component.ngOnInit();
      expect(component.selectedCases.length).toEqual(2);
    });

    it('should call watchCases for activity', () => {
      component['watchResults']();
      expect(activitySocketService.watchCases).toHaveBeenCalled();
    });

    it('should only watch cases once for duplicate result view refreshes', () => {
      activitySocketService.watchCases.calls.reset();
      (component as any).lastWatchedCaseIdsKey = null;

      const refreshedResultView: SearchResultView = {
        ...RESULT_VIEW,
        columns: RESULT_VIEW.columns.slice(0),
        results: RESULT_VIEW.results.slice(0),
        hasDrafts: RESULT_VIEW.hasDrafts
      };

      component.resultView = refreshedResultView;
      component.ngOnChanges({ resultView: new SimpleChange(null, refreshedResultView, false) });
      component.resultView = refreshedResultView;
      component.ngOnChanges({ resultView: new SimpleChange(refreshedResultView, refreshedResultView, false) });

      expect(activitySocketService.watchCases).toHaveBeenCalledTimes(1);
      expect(activitySocketService.watchCases).toHaveBeenCalledWith(
        refreshedResultView.results.map(result => result.case_id)
      );
    });

    it('should watch cases again when the result view case ids change', () => {
      activitySocketService.watchCases.calls.reset();
      (component as any).lastWatchedCaseIdsKey = null;

      const initialResultView: SearchResultView = {
        ...RESULT_VIEW,
        columns: RESULT_VIEW.columns.slice(0),
        results: RESULT_VIEW.results.slice(0),
        hasDrafts: RESULT_VIEW.hasDrafts
      };

      const updatedResultView: SearchResultView = {
        ...RESULT_VIEW,
        columns: RESULT_VIEW.columns.slice(0),
        results: [
          ...RESULT_VIEW.results.slice(0, RESULT_VIEW.results.length - 1),
          {
            case_id: '0000000000009999',
            case_fields: {
              PersonFirstName: 'Ada',
              PersonLastName: 'Lovelace',
              PersonAddress: 'St James\'s Square, London, England, SW1Y 4LE'
            },
            supplementary_data: {
              orgs_assigned_users: { '9QV1DT1': 3 }
            }
          }
        ],
        hasDrafts: RESULT_VIEW.hasDrafts
      };

      component.resultView = initialResultView;
      component.ngOnChanges({ resultView: new SimpleChange(null, initialResultView, false) });
      component.resultView = updatedResultView;
      component.ngOnChanges({ resultView: new SimpleChange(initialResultView, updatedResultView, false) });

      expect(activitySocketService.watchCases).toHaveBeenCalledTimes(2);
      expect(activitySocketService.watchCases.calls.argsFor(1)[0]).toEqual(
        updatedResultView.results.map(result => result.case_id)
      );
    });

    it('should defer the initial watch until the socket connects', () => {
      const caseIds = RESULT_VIEW.results.map(result => result.case_id);
      activitySocketService.connected.next(false);
      activitySocketService.watchCases.calls.reset();
      (component as any).lastWatchedCaseIdsKey = null;

      component.resultView = RESULT_VIEW;
      component.ngOnChanges({ resultView: new SimpleChange(null, RESULT_VIEW, true) });

      expect(activitySocketService.watchCases).not.toHaveBeenCalled();

      activitySocketService.connected.next(true);

      expect(activitySocketService.watchCases).toHaveBeenCalledTimes(1);
      expect(activitySocketService.watchCases).toHaveBeenCalledWith(caseIds);
    });

    it('should not watch cases twice on initial load when the socket is already connected', () => {
      activitySocketService.connected.next(true);

      expect(activitySocketService.watchCases).toHaveBeenCalledTimes(1);
      expect(activitySocketService.watchCases).toHaveBeenCalledWith(
        RESULT_VIEW.results.map(result => result.case_id)
      );
    });

    it('should watch the same cases again when a new socket connects', () => {
      const caseIds = RESULT_VIEW.results.map(result => result.case_id);
      activitySocketService.watchCases.calls.reset();

      activitySocketService.connected.next(false);
      activitySocketService.connected.next(true);

      expect(activitySocketService.watchCases).toHaveBeenCalledTimes(1);
      expect(activitySocketService.watchCases).toHaveBeenCalledWith(caseIds);
    });

    it('should not duplicate watch calls for repeated connected notifications on the same socket', () => {
      activitySocketService.watchCases.calls.reset();

      activitySocketService.connected.next(true);
      activitySocketService.connected.next(true);

      expect(activitySocketService.watchCases).not.toHaveBeenCalled();
    });

    it('should stop watching the last watched cases when destroyed', () => {
      const caseIds = RESULT_VIEW.results.map(result => result.case_id);

      component.ngOnDestroy();

      expect(activitySocketService.stopAllCase).toHaveBeenCalledWith(caseIds, true);
    });

    it('should call clickCase emit when goToCase is triggered', () => {
      spyOn(component.clickCase, 'emit');
      component.goToCase('DRAFT190');
      expect(component.clickCase.emit).toHaveBeenCalled();
    });
  });

  describe('without results', () => {
    const PAGINATION_METADATA: PaginationMetadata = {
      totalResultsCount: 0,
      totalPagesCount: 0
    };
    const RESULT_VIEW: SearchResultView = {
      columns: [
        {
          case_field_id: 'PersonFirstName',
          case_field_type: {
            id: 'Text',
            type: 'Text'
          },
          label: 'First name',
          order: 2
        },
        {
          case_field_id: 'PersonLastName',
          case_field_type: {
            id: 'Text',
            type: 'Text'
          },
          label: 'Last name',
          order: 1
        },
        {
          case_field_id: 'PersonAddress',
          case_field_type: {
            id: 'Text',
            type: 'Text'
          },
          label: 'Address',
          order: 1
        }
      ],
      results: [],
      hasDrafts: () => false
    };

    let fixture: ComponentFixture<SearchResultComponent>;
    let component: SearchResultComponent;
    let de: DebugElement;

    const switchMap = {
      switchMap: () => ({
        retryWhen: () => ({
          subscribe: () => ({})
        })
      })
    };

    let activityService: any;
    let appConfig: any;
    const caseReferencePipe = new CaseReferencePipe();
    const caseActivityComponent: any = MockComponent({
      selector: 'ccd-activity',
      inputs: ['caseId', 'displayMode']
    });
    let activitySocketService: any;
    

    beforeEach(waitForAsync(() => {
       activityService = {
          mode: MODES.polling,
          modeSubject: new BehaviorSubject<string>(MODES.polling),
          isEnabled: true,
          postViewActivity: jasmine.createSpy('postViewActivity').and.returnValue(of()),
          errorSource: new Subject<any>()
        };

        activitySocketService = {
          watching: [],
          isEnabled: true,
          connected: new BehaviorSubject<boolean>(true),
          watchCases: jasmine.createSpy('watchCases'),
          stopAllCase: jasmine.createSpy('stopAllCase')
        };

      appConfig = createSpyObj('appConfig', ['getPaginationPageSize']);
      appConfig.getPaginationPageSize.and.returnValue(25);
      TestBed
        .configureTestingModule({
          imports: [
            RouterTestingModule,
            caseActivityComponent
          ],
          declarations: [
            FieldReadComponent,
            SearchResultComponent,
            SortSearchResultPipe,
            CaseReferencePipe,

            // Mocks
            MockRpxTranslatePipe,
            PaginatePipe
          ],
          schemas: [NO_ERRORS_SCHEMA],
          providers: [
            PlaceholderService,
            FieldsUtils,
            SearchResultViewItemComparatorFactory,
            { provide: ActivityService, useValue: activityService },
            PaginationService,
            { provide: AppConfig, useValue: appConfig },
            { provide: CaseReferencePipe, useValue: caseReferencePipe },
            BrowserService,
            SessionStorageService,
            { provide: ActivitySocketService, useValue: activitySocketService },
          ]
        })
        .compileComponents();

      fixture = TestBed.createComponent(SearchResultComponent);
      component = fixture.componentInstance;

      component.resultView = RESULT_VIEW;
      component.paginationMetadata = PAGINATION_METADATA;
      component.ngOnChanges({ resultView: new SimpleChange(null, RESULT_VIEW, true) });

      de = fixture.debugElement;
      fixture.detectChanges();
    }));

    it('should display error message when no results', () => {
      const error = de.query(By.css('div.notification'));
      expect(error).toBeTruthy();
    });

    it('should not display table when no results', () => {
      component.paginationMetadata = {
        totalResultsCount: 1,
        totalPagesCount: 1
      };

      fixture.detectChanges();

      const table = de.query(By.css('table'));

      expect(table).toBeFalsy();
    });

    it('should not display table when no pagination metadata', () => {
      component.resultView.results.push(new SearchResultViewItem());

      fixture.detectChanges();

      const table = de.query(By.css('table'));

      expect(table).toBeFalsy();
    });

    it('should not display pagination controls when no results', () => {
      component.paginationMetadata = {
        totalResultsCount: 1,
        totalPagesCount: 1
      };

      fixture.detectChanges();

      const pagination = de.queryAll(By.css('pagination-controls.pagination'));

      expect(pagination.length).toBeFalsy();
    });

    it('should not display pagination controls when no metadata', () => {
      component.resultView.results.push(new SearchResultViewItem());

      fixture.detectChanges();

      const pagination = de.queryAll(By.css('pagination-controls.pagination'));

      expect(pagination.length).toBeFalsy();
    });

    it('should not display pagination header when no metadata', () => {
      component.resultView.results.push(new SearchResultViewItem());

      fixture.detectChanges();

      const pagination = de.query(By.css('div.pagination-top'));
      expect(pagination).toBeFalsy();
    });

    it('should return true if the column is sorted in ascending order', () => {
      const column = { case_field_id: 'PersonFirstName' } as SearchResultViewColumn;
      component.consumerSortParameters = { column: 'PersonFirstName', order: SortOrder.ASCENDING, type: 'Text' };

      expect(component.isSortAscending(column)).toBe(true);
    });

    it('should return false if the column is sorted in descending order', () => {
      const column = { case_field_id: 'PersonFirstName' } as SearchResultViewColumn;
      component.consumerSortParameters = { column: 'PersonFirstName', order: SortOrder.DESCENDING, type: 'Text' };

      expect(component.isSortAscending(column)).toBe(false);
    });

    it('should return null if the column is not sorted', () => {
      const column = { case_field_id: 'PersonFirstName' } as SearchResultViewColumn;
      component.consumerSortParameters = { column: 'PersonLastName', order: SortOrder.ASCENDING, type: 'Text' };

      expect(component.isSortAscending(column)).toBe(null);
    });

    it('should call watchCases for activity with empty array if there is no result', () => {
      component['watchResults']();
      expect(activitySocketService.watchCases).toHaveBeenCalledWith([]);
    });
  });
});
