import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { RpxLanguage, RpxTranslationService } from 'rpx-xui-translation';
import { BehaviorSubject } from 'rxjs';
import { MockRpxTranslatePipe } from '../../../../../test/mock-rpx-translate.pipe';
import { PVP_DISPLAY_TEXT, PVP_FLAG_CODE } from '../../utils/case-flag-priority.utils';
import { FlagDetail } from '../../domain';
import { CaseFlagStatus } from '../../enums';
import { FlagFieldDisplayPipe } from '../../pipes';
import { CaseFlagTableComponent } from './case-flag-table.component';

describe('CaseFlagTableComponent', () => {
  let component: CaseFlagTableComponent;
  let fixture: ComponentFixture<CaseFlagTableComponent>;
  let mockRpxTranslationService: any;
  const flagData = {
    flags: {
      partyName: 'John Smith',
      roleOnCase: '',
      details: [{
        name: 'Original PVP label',
        subTypeValue: '',
        subTypeKey: '',
        otherDescription: '',
        flagComment: 'PVP comment',
        flagUpdateComment: 'Flag update comment for first flag',
        dateTimeModified: new Date('2021-09-09 00:00:00'),
        dateTimeCreated: new Date('2021-09-09 00:00:00'),
        path: [],
        hearingRelevant: false,
        flagCode: PVP_FLAG_CODE,
        status: CaseFlagStatus.ACTIVE
      },
      {
        name: 'Sign Language Interpreter',
        name_cy: 'Dehonglydd Iaith Arwyddion',
        subTypeValue: 'British Sign Language (BSL)',
        subTypeValue_cy: 'Iaith Arwyddion Prydain (BSL)',
        subTypeKey: 'bfi',
        otherDescription: 'English description for Other',
        otherDescription_cy: 'Disgrifiad Cymraeg ar gyfer Arall',
        flagComment: 'An English comment',
        flagComment_cy: 'Sylw Cymreig',
        flagUpdateComment: 'Flag update comment for second flag',
        dateTimeModified: new Date('2021-09-09 00:00:00'),
        dateTimeCreated: new Date('2021-09-09 00:00:00'),
        path: [],
        hearingRelevant: false,
        flagCode: '',
        status: CaseFlagStatus.ACTIVE
      }] as FlagDetail[]
    },
    pathToFlagsFormGroup: '',
    caseField: null
  };

  beforeEach(waitForAsync(() => {
    const source = new BehaviorSubject<RpxLanguage>('en');
    let currentLanguage: RpxLanguage = 'en';
    mockRpxTranslationService = {
      language$: source.asObservable(),
      set language(lang: RpxLanguage) {
        currentLanguage = lang;
        source.next(lang);
      },
      get language() {
        return currentLanguage;
      }
    };
    TestBed.configureTestingModule({
      schemas: [ CUSTOM_ELEMENTS_SCHEMA ],
      declarations: [ CaseFlagTableComponent, MockRpxTranslatePipe, FlagFieldDisplayPipe ],
      providers: [
        { provide: RpxTranslationService, useValue: mockRpxTranslationService }
      ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CaseFlagTableComponent);
    component = fixture.componentInstance;
    component.caseFlagsExternalUser = false;
    // Set default translation language to English
    mockRpxTranslationService.language = 'en';
    fixture.detectChanges();
  });

  it('should create component', () => {
    expect(component).toBeTruthy();
  });

  it('should display case flag table if there is case flag data', () => {
    component.flagData = flagData;
    fixture.detectChanges();
    const tableElement = fixture.debugElement.nativeElement.querySelector('govuk-table');
    expect(tableElement).toBeDefined();
  });

  it('should not display case flag table if there is no case flag data', () => {
    component.flagData = null;
    fixture.detectChanges();
    const tableElement = fixture.debugElement.nativeElement.querySelector('govuk-table');
    expect(tableElement).toBeNull();
  });

  it('should not display the blank column when displaying case flags', () => {
    component.flagData = flagData;
    fixture.detectChanges();
    const caseViewerFieldLabelElement = fixture.debugElement.nativeElement.querySelector('#case-viewer-field-label');
    expect(caseViewerFieldLabelElement).toBeNull();
  });

  it('should display the sub-type value (i.e. language name) when displaying a "language interpreter" case flag type', () => {
    component.flagData = flagData;
    fixture.detectChanges();
    const tableCellElements = fixture.debugElement.nativeElement.querySelectorAll('.govuk-table__cell');
    // Check that the first element of the second row of five (i.e. sixth element) contains the language name
    expect(tableCellElements.length).toBe(10);
    expect(tableCellElements[5].textContent).toContain(flagData.flags.details[1].subTypeValue);
  });

  it('should display the flag update comment for internal users if the case flag status is "Not approved" or "Inactive"', () => {
    flagData.flags.details[1].status = CaseFlagStatus.NOT_APPROVED;
    component.flagData = flagData;
    fixture.detectChanges();
    let tableCellElements = fixture.debugElement.nativeElement.querySelectorAll('.govuk-table__cell');
    // Check that the second element of the second row of five (i.e. seventh element) contains the flag update comment
    expect(tableCellElements.length).toBe(10);
    expect(tableCellElements[6].textContent).toContain(`Update Reason: ${flagData.flags.details[1].flagUpdateComment}`);
    // Change flag status to other than "Not approved" or "Inactive", which should hide the flag update comment
    flagData.flags.details[1].status = CaseFlagStatus.ACTIVE;
    component.flagData = flagData;
    fixture.detectChanges();
    tableCellElements = fixture.debugElement.nativeElement.querySelectorAll('.govuk-table__cell');
    // Check that the second element of the second row of five (i.e. seventh element) does not contain the flag update comment
    expect(tableCellElements.length).toBe(10);
    expect(tableCellElements[6].textContent).not.toContain(`Update Reason: ${flagData.flags.details[1].flagUpdateComment}`);
    // Change flag status to "Inactive", which should unhide the flag update comment
    flagData.flags.details[1].status = CaseFlagStatus.INACTIVE;
    component.flagData = flagData;
    fixture.detectChanges();
    tableCellElements = fixture.debugElement.nativeElement.querySelectorAll('.govuk-table__cell');
    // Check that the second element of the second row of five (i.e. seventh element) contains the flag update comment
    expect(tableCellElements.length).toBe(10);
    expect(tableCellElements[6].textContent).toContain(`Update Reason: ${flagData.flags.details[1].flagUpdateComment}`);
  });

  it('should display the flag update comment for external users if the case flag status is "Not approved" or "Inactive"', () => {
    flagData.flags.details[1].status = CaseFlagStatus.NOT_APPROVED;
    component.flagData = flagData;
    component.caseFlagsExternalUser = true;
    fixture.detectChanges();
    let tableCellElements = fixture.debugElement.nativeElement.querySelectorAll('.govuk-table__cell');
    // Check that the second element of the second row of five (i.e. seventh element) contains the flag update comment
    expect(tableCellElements.length).toBe(10);
    expect(tableCellElements[6].textContent).toContain(`Update Reason: ${flagData.flags.details[1].flagUpdateComment}`);
    // Change flag status to "Inactive"
    flagData.flags.details[1].status = CaseFlagStatus.INACTIVE;
    component.flagData = flagData;
    fixture.detectChanges();
    tableCellElements = fixture.debugElement.nativeElement.querySelectorAll('.govuk-table__cell');
    // Check that the second element of the second row of five (i.e. seventh element) contains the flag update comment
    expect(tableCellElements.length).toBe(10);
    expect(tableCellElements[6].textContent).toContain(`Update Reason: ${flagData.flags.details[1].flagUpdateComment}`);
  });

  it('should display recorded reasons for all four statuses in each support flag category', () => {
    const reason = 'Recorded status reason';
    const flagCodes = ['RA0042', 'SM0003', 'CF0014', 'PF0015'];
    const details = flagCodes.flatMap(flagCode => Object.values(CaseFlagStatus).map(status => ({
      ...flagData.flags.details[1], flagCode, status, flagUpdateComment: reason
    })));
    component.showAllSupportFlagReasons = true;
    component.flagData = { ...flagData, flags: { ...flagData.flags, details } };

    fixture.detectChanges();

    const rows: HTMLTableRowElement[] = Array.from(fixture.nativeElement.querySelectorAll('tbody tr'));
    expect(rows.map(row => row.cells[1].textContent)).toEqual(details.map(() => jasmine.stringContaining(reason)));
  });

  it('should display a Welsh-only reason for a support flag and omit the reason label when no reason exists', () => {
    const welshReason = 'Rheswm wedi ei gofnodi';
    const flag = {
      ...flagData.flags.details[1], flagCode: 'CF0014', status: CaseFlagStatus.ACTIVE, flagUpdateComment: null
    };
    component.showAllSupportFlagReasons = true;
    component.flagData = {
      ...flagData,
      flags: { ...flagData.flags, details: [{ ...flag, flagUpdateComment_cy: welshReason }, flag] }
    };

    fixture.detectChanges();

    const rows = fixture.nativeElement.querySelectorAll('tbody tr');
    expect(rows[0].textContent).toContain(welshReason);
    expect(rows[1].textContent).not.toContain('Update Reason');
  });

  for (const status of [CaseFlagStatus.ACTIVE, CaseFlagStatus.REQUESTED]) {
    it(`should display the ${status} reason for Other with either support path shape`, () => {
      const flag = { ...flagData.flags.details[0], flagCode: 'OT0001', status, path: [{ value: 'Party' }] };
      const category = { value: 'Reasonable adjustment' };
      component.showAllSupportFlagReasons = true;

      expect(component.showStatusReason({ ...flag, path: [category] })).toBe(true);
      expect(component.showStatusReason({ ...flag, path: [...flag.path, category] })).toBe(true);
      expect(component.showStatusReason(flag)).toBe(false);
    });

    it(`should preserve the hidden ${status} reason for external users, earlier versions, and non-support flags`, () => {
      const flag = { ...flagData.flags.details[0], status };
      const supportFlag = { ...flag, flagCode: 'RA0042' };
      component.flagData = { ...flagData, flags: { ...flagData.flags, details: [supportFlag] } };
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).not.toContain(supportFlag.flagUpdateComment);

      component.showAllSupportFlagReasons = true;
      component.caseFlagsExternalUser = true;
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).not.toContain(supportFlag.flagUpdateComment);

      component.caseFlagsExternalUser = false;
      component.flagData = { ...flagData, flags: { ...flagData.flags, details: [flag] } };
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).not.toContain(flag.flagUpdateComment);
    });
  }

  it('should not display "Update Reason: " for internal users if no flag update comment for "Not approved" or "Inactive" flag', () => {
    flagData.flags.details[1].status = CaseFlagStatus.NOT_APPROVED;
    flagData.flags.details[1].flagUpdateComment = null;
    component.flagData = flagData;
    fixture.detectChanges();
    let tableCellElements = fixture.debugElement.nativeElement.querySelectorAll('.govuk-table__cell');
    // Check that the second element of the second row of five (i.e. seventh element) does not contain "Update Reason: "
    expect(tableCellElements.length).toBe(10);
    expect(tableCellElements[6].textContent).not.toContain('Update Reason: ');
    // Change flag status to "Inactive"
    flagData.flags.details[1].status = CaseFlagStatus.INACTIVE;
    component.flagData = flagData;
    fixture.detectChanges();
    tableCellElements = fixture.debugElement.nativeElement.querySelectorAll('.govuk-table__cell');
    // Check that the second element of the second row of five (i.e. seventh element) does not contain "Update Reason: "
    expect(tableCellElements.length).toBe(10);
    expect(tableCellElements[6].textContent).not.toContain('Update Reason: ');
  });

  it('should display English values for flag name, "Other" description, sub-type value, and comments if in default language', () => {
    component.flagData = flagData;
    fixture.detectChanges();
    const tableCellElements = fixture.debugElement.nativeElement.querySelectorAll('.govuk-table__cell');
    // Check that the first element of the second row of five (i.e. sixth element) contains content in English
    expect(tableCellElements.length).toBe(10);
    expect(tableCellElements[5].textContent).toContain(flagData.flags.details[1].name);
    expect(tableCellElements[5].textContent).toContain(flagData.flags.details[1].otherDescription);
    expect(tableCellElements[5].textContent).toContain(flagData.flags.details[1].subTypeValue);
    // Check that the second element of the second row of five (i.e. seventh element) contains comments in English
    expect(tableCellElements[6].textContent).toContain(flagData.flags.details[1].flagComment);
  });

  it('should display Welsh values for flag name, "Other" description, sub-type value, and comments if in Welsh language mode', () => {
    mockRpxTranslationService.language = 'cy';
    component.flagData = flagData;
    fixture.detectChanges();
    const tableCellElements = fixture.debugElement.nativeElement.querySelectorAll('.govuk-table__cell');
    // Check that the first element of the second row of five (i.e. sixth element) contains content in Welsh
    expect(tableCellElements.length).toBe(10);
    expect(tableCellElements[5].textContent).toContain(flagData.flags.details[1].name_cy);
    expect(tableCellElements[5].textContent).toContain(flagData.flags.details[1].otherDescription_cy);
    expect(tableCellElements[5].textContent).toContain(flagData.flags.details[1].subTypeValue_cy);
    // Check that the second element of the second row of five (i.e. seventh element) contains comments in Welsh
    expect(tableCellElements[6].textContent).toContain(flagData.flags.details[1].flagComment_cy);
  });

  it('should render active PF0021 with icon and uppercase & bold PVP prefix label', () => {
    component.flagData = flagData;
    fixture.detectChanges();

    const firstNameCell = fixture.debugElement.nativeElement.querySelectorAll('.govuk-table__cell')[0];
    const firstCommentCell = fixture.debugElement.nativeElement.querySelectorAll('.govuk-table__cell')[1];
    const pvpIconElement = firstNameCell.querySelector('svg.hmcts-banner__icon');
    const pvpLabelElement = firstNameCell.querySelector('[class~="govuk-!-font-weight-bold"]');
    const pvpCommentElement = firstCommentCell.firstElementChild as HTMLElement;

    expect(pvpIconElement).toBeTruthy();
    expect(pvpIconElement.getAttribute('role')).toBe('presentation');
    expect(pvpLabelElement).toBeTruthy();
    expect(pvpLabelElement.tagName.toLowerCase()).toBe('span');
    expect(pvpLabelElement.textContent).toContain(PVP_DISPLAY_TEXT);
    expect(pvpCommentElement).toBeTruthy();
    expect(pvpCommentElement.classList.contains('govuk-!-font-weight-bold')).toBe(true);
    expect(pvpCommentElement.textContent).toContain(flagData.flags.details[0].flagComment);
    expect(firstNameCell.textContent).toContain(PVP_DISPLAY_TEXT);
    expect(firstNameCell.textContent).not.toContain('Original PVP label');
  });

  it('should not render PF0021 override label/icon when the PVP flag is inactive', () => {
    flagData.flags.details[0].status = CaseFlagStatus.INACTIVE;
    component.flagData = flagData;
    fixture.detectChanges();

    const firstNameCell = fixture.debugElement.nativeElement.querySelectorAll('.govuk-table__cell')[0];
    const firstCommentCell = fixture.debugElement.nativeElement.querySelectorAll('.govuk-table__cell')[1];
    const pvpIconElement = firstNameCell.querySelector('svg.hmcts-banner__icon');
    const pvpLabelElement = firstNameCell.querySelector('[class~="govuk-!-font-weight-bold"]');
    const pvpCommentElement = firstCommentCell.firstElementChild as HTMLElement;

    expect(pvpIconElement).toBeNull();
    expect(pvpLabelElement).toBeNull();
    expect(pvpCommentElement).toBeTruthy();
    expect(pvpCommentElement.classList.contains('govuk-!-font-weight-bold')).toBe(false);
    expect(firstNameCell.textContent).not.toContain(PVP_DISPLAY_TEXT);
    expect(firstNameCell.textContent).toContain('Original PVP label');
  });
});
