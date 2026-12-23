import {
  ChangeDetectorRef,
  CUSTOM_ELEMENTS_SCHEMA,
  DebugElement,
} from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick, waitForAsync } from '@angular/core/testing';
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { BehaviorSubject, of, Subject } from 'rxjs';
import { CaseEditDataService } from '../../../commons/case-edit-data/case-edit-data.service';
import { CaseEditValidationError } from '../../../commons/case-edit-data/case-edit-validation.model';
import { PlaceholderService } from '../../../directives/substitutor/services/placeholder.service';
import {
  CaseEventData,
  CaseEventTrigger,
  CaseField,
  Draft,
  DRAFT_PREFIX,
  FieldType,
  HttpError,
  Jurisdiction,
  CaseTab
} from '../../../domain';
import { aCaseField } from '../../../fixture/shared.test.fixture';
import { CcdPageFieldsPipe } from '../../../pipes';
import { CaseReferencePipe } from '../../../pipes/case-reference/case-reference.pipe';
import { CcdCaseTitlePipe } from '../../../pipes/case-title';
import { CcdCYAPageLabelFilterPipe } from '../../../pipes/complex/ccd-cyapage-label-filter.pipe';
import { FieldsFilterPipe } from '../../../pipes/complex/fields-filter.pipe';
import {
  AddressesService,
  CaseFieldService,
  FieldTypeSanitiser,
  FormErrorService,
  FormValueService,
  JurisdictionService,
  LoadingService,
  MultipageComponentStateService,
  SearchService,
} from '../../../services';
import { ValidPageListCaseFieldsService } from '../services/valid-page-list-caseFields.service';
import { FieldsUtils } from '../../../services/fields/fields.utils';
import { text } from '../../../test/helpers';
import { MockRpxTranslatePipe } from '../../../test/mock-rpx-translate.pipe';
import { SaveOrDiscardDialogComponent } from '../../dialogs/save-or-discard-dialog/save-or-discard-dialog.component';
import { CallbackErrorsContext } from '../../error/domain/error-context';
import { CaseEditGenericErrorsComponent } from '../case-edit-generic-errors/case-edit-generic-errors.component';
import { CaseEditComponent } from '../case-edit/case-edit.component';
import { Wizard, WizardPage } from '../domain';
import { PageValidationService } from '../services';
import { CaseEditPageText } from './case-edit-page-text.enum';
import { CaseEditPageComponent } from './case-edit-page.component';
import { ShowCondition } from '../../../directives';
import createSpyObj = jasmine.createSpyObj;
import { LinkedCasesService } from '../../palette/linked-cases/services/linked-cases.service';
import { CaseFlagStateService } from '../services/case-flag-state.service';
import { FocusService } from '../../../services/window/focus.service'

describe('CaseEditPageComponent - creation and update event trigger tests', () => {
  let component: CaseEditPageComponent;

  const mockSearchService = jasmine.createSpyObj('SearchService', [
    'retrieveState',
    'storeState',
  ]);
  const mockStore = jasmine.createSpyObj('Store', ['dispatch']);

  const CASE_TYPES_2 = [
    {
      id: 'Benefit_Xui',
      name: 'Benefit_Xui',
      description: '',
      states: [],
      events: [],
    }];
  const MOCK_JURISDICTION: Jurisdiction[] = [{
    id: 'JURI_1',
    name: 'Jurisdiction 1',
    description: '',
    caseTypes: CASE_TYPES_2
  }];

  const searchService = createSpyObj<SearchService>('SearchService', ['searchCases', 'searchCasesByIds', 'search']);
  searchService.searchCasesByIds.and.returnValue(of({}));
  const jurisdictionService = createSpyObj<JurisdictionService>('JurisdictionService', ['getJurisdictions']);
  jurisdictionService.getJurisdictions.and.returnValue(of(MOCK_JURISDICTION));
  const linkedCasesService = new LinkedCasesService(jurisdictionService, searchService);

  const focusService = createSpyObj<FocusService>('FocusService', ['focus']);

  const initializeComponent = ({
    caseEdit = {},
    formValueService = {},
    formErrorService = {},
    route = {},
    cdRef = {},
    pageValidationService = {},
    dialog = {},
    caseFieldService = {},
    caseEditDataService = {},
    loadingService = {},
    validPageListCaseFieldsService = {},
    multipageComponentStateService = new MultipageComponentStateService(),
    addressesService = {},
    linkedCasesService = {},
    caseFlagStateService = new CaseFlagStateService(),
    fs = focusService
  }) =>
    new CaseEditPageComponent(
    caseEdit as CaseEditComponent,
    route as ActivatedRoute,
    formValueService as FormValueService,
    formErrorService as FormErrorService,
    cdRef as ChangeDetectorRef,
    pageValidationService as PageValidationService,
    dialog as MatDialog,
    caseFieldService as CaseFieldService,
    caseEditDataService as CaseEditDataService,
    loadingService as LoadingService,
    validPageListCaseFieldsService as ValidPageListCaseFieldsService,
    multipageComponentStateService as MultipageComponentStateService,
    addressesService as AddressesService,
    linkedCasesService as LinkedCasesService,
    caseFlagStateService as CaseFlagStateService,
    fs as FocusService
    );

  it('should create', () => {
    component = initializeComponent({});

    expect(component).toBeTruthy();
  });

  describe('multipageComponentStateService', () => {
    it('should trigger previous step with the multi-page component state service', () => {
      const multipageComponentStateService: MultipageComponentStateService = new MultipageComponentStateService();
      const component:CaseEditPageComponent = initializeComponent({ multipageComponentStateService });
      multipageComponentStateService.resetJourneyCollection();
      spyOn(multipageComponentStateService, 'previous');

      multipageComponentStateService.setInstigator(component);
      component.previousStep();

      expect(multipageComponentStateService.previous).toHaveBeenCalled();
    });

    it('should trigger next step with the multi-page component state service', () => {
      const multipageComponentStateService: MultipageComponentStateService = new MultipageComponentStateService();
      const caseEditDataService: CaseEditDataService = new CaseEditDataService();
      const component:CaseEditPageComponent = initializeComponent({ multipageComponentStateService, caseEditDataService });
      spyOn(multipageComponentStateService, 'next');

      multipageComponentStateService.setInstigator(component);
      component.nextStep();

      expect(multipageComponentStateService.next).toHaveBeenCalled();
    });

    it('should reset the multi-page component state service on destruction',  () => {
      const multipageComponentStateService: MultipageComponentStateService = new MultipageComponentStateService();
      const component:CaseEditPageComponent = initializeComponent({ multipageComponentStateService });
      spyOn(multipageComponentStateService, 'reset');

      multipageComponentStateService.setInstigator(component);
      component.ngOnDestroy();

      expect(multipageComponentStateService.reset).toHaveBeenCalled();
    });
  });

  describe('error summary focus', () => {
    const setUp = () => {
      const caseEditDataService = new CaseEditDataService();
      const component = initializeComponent({ caseEdit: { caseDetails: {} }, caseEditDataService });
      component.eventTrigger = { name: 'Link cases' } as CaseEventTrigger;
      const summary = document.createElement('div');
      summary.tabIndex = -1;
      document.body.appendChild(summary);
      (component as any).errorSummary = { nativeElement: summary };
      (component as any).syncCaseEditDataService();
      return { component, caseEditDataService, summary };
    };

    it('moves focus to the error summary once validation errors are shown', fakeAsync(() => {
      const { component, caseEditDataService, summary } = setUp();

      caseEditDataService.addFormValidationError({ id: 'field1', message: 'Field 1 is required' });
      caseEditDataService.addFormValidationError({ id: 'field2', message: 'Field 2 is required' });
      tick();

      expect(document.activeElement).toBe(summary);
      component.ngOnDestroy();
      summary.remove();
    }));

    it('does not move focus when the errors are cleared', fakeAsync(() => {
      const { component, caseEditDataService, summary } = setUp();

      caseEditDataService.clearFormValidationErrors();
      tick();

      expect(document.activeElement).not.toBe(summary);
      component.ngOnDestroy();
      summary.remove();
    }));
  });

  describe('journey page state helpers', () => {
    const createJourney = (overrides = {}): any => ({
      next: jasmine.createSpy('next'),
      previous: jasmine.createSpy('previous'),
      hasNext: () => true,
      hasPrevious: () => true,
      isFinished: () => false,
      isStart: () => false,
      onPageChange: () => undefined,
      journeyId: 'journeyId',
      journeyPageNumber: 1,
      journeyStartPageNumber: 1,
      journeyEndPageNumber: 3,
      journeyPreviousPageNumber: 0,
      childJourney: null,
      fieldState: 1,
      ...overrides
    });

    it('should prefer linked cases page over field state when returning the journey page number', () => {
      const multipageComponentStateService: MultipageComponentStateService = new MultipageComponentStateService();
      multipageComponentStateService.setJourneyCollection([
        createJourney({ fieldState: 2, linkedCasesPage: 4 })
      ]);
      component = initializeComponent({ multipageComponentStateService });

      expect(component.getPageNumber()).toBe(4);
    });

    it('should return field state as the journey page number when linked cases page is not set', () => {
      const multipageComponentStateService: MultipageComponentStateService = new MultipageComponentStateService();
      multipageComponentStateService.setJourneyCollection([
        createJourney({ fieldState: 2 })
      ]);
      component = initializeComponent({ multipageComponentStateService });

      expect(component.getPageNumber()).toBe(2);
    });

    it('should determine whether the current journey is at the start or end', () => {
      const multipageComponentStateService: MultipageComponentStateService = new MultipageComponentStateService();
      multipageComponentStateService.setJourneyCollection([
        createJourney({ fieldState: 3, journeyStartPageNumber: 1, journeyEndPageNumber: 3 })
      ]);
      component = initializeComponent({ multipageComponentStateService });

      expect(component.isAtStart()).toBe(false);
      expect(component.isAtEnd()).toBe(true);
    });

    it('should fall back to the previous page state when deciding if previous is disabled outside a journey', () => {
      component = initializeComponent({});

      component.hasPreviousPage$.next(false);
      expect(component.isDisabled()).toBe(true);

      component.hasPreviousPage$.next(true);
      expect(component.isDisabled()).toBe(false);
    });

    it('should disable previous when the active journey is at the start', () => {
      const multipageComponentStateService: MultipageComponentStateService = new MultipageComponentStateService();
      multipageComponentStateService.setJourneyCollection([
        createJourney({ fieldState: 1, journeyStartPageNumber: 1 })
      ]);
      component = initializeComponent({ multipageComponentStateService });

      expect(component.isDisabled()).toBe(true);
    });
  });

  describe('navigation helpers', () => {
    const createJourney = (overrides = {}): any => ({
      next: jasmine.createSpy('next'),
      previous: jasmine.createSpy('previous'),
      hasNext: () => true,
      hasPrevious: () => true,
      isFinished: () => false,
      isStart: () => false,
      onPageChange: () => undefined,
      journeyId: 'journeyId',
      journeyPageNumber: 1,
      journeyStartPageNumber: 1,
      journeyEndPageNumber: 3,
      journeyPreviousPageNumber: 0,
      childJourney: null,
      fieldState: 1,
      ...overrides
    });

    it('should delegate final journey navigation to submit and cancel', () => {
      component = initializeComponent({});
      spyOn(component, 'submit');
      spyOn(component, 'cancel');

      component.onFinalNext();
      component.onFinalPrevious();

      expect(component.submit).toHaveBeenCalled();
      expect(component.cancel).toHaveBeenCalled();
    });

    it('should update form data, move back, and step the child journey when returning to the previous page', async () => {
      const multipageComponentStateService: MultipageComponentStateService = new MultipageComponentStateService();
      const caseEditDataServiceMock = createSpyObj<CaseEditDataService>('CaseEditDataService', ['clearFormValidationErrors']);
      const focusServiceMock = createSpyObj<FocusService>('FocusService', ['focus']);
      const caseEventData = {
        data: { field1: 'current page value' },
        event_data: { field1: 'previous page value' }
      } as unknown as CaseEventData;
      multipageComponentStateService.setJourneyCollection([createJourney({ fieldState: 2 })]);
      component = initializeComponent({
        caseEditDataService: caseEditDataServiceMock,
        multipageComponentStateService,
        fs: focusServiceMock
      });
      spyOn(component, 'buildCaseEventData').and.returnValue(caseEventData);
      spyOn(component, 'updateFormData');
      spyOn(component, 'previous');
      spyOn(component, 'previousStep').and.returnValue(Promise.resolve(true));

      await component.toPreviousPage();

      expect(caseEventData.data).toEqual(caseEventData.event_data);
      expect(component.updateFormData).toHaveBeenCalledWith(caseEventData);
      expect(component.previous).toHaveBeenCalled();
      expect(component.previousStep).toHaveBeenCalled();
      expect(focusServiceMock.focus).toHaveBeenCalled();
    });

    it('should not step the child journey when returning to the previous page outside a journey', () => {
      const caseEditDataServiceMock = createSpyObj<CaseEditDataService>('CaseEditDataService', ['clearFormValidationErrors']);
      const caseEventData = {
        data: { field1: 'current page value' },
        event_data: { field1: 'previous page value' }
      } as unknown as CaseEventData;
      component = initializeComponent({ caseEditDataService: caseEditDataServiceMock });
      spyOn(component, 'buildCaseEventData').and.returnValue(caseEventData);
      spyOn(component, 'updateFormData');
      spyOn(component, 'previous');
      spyOn(component, 'previousStep');

      component.toPreviousPage();

      expect(component.previousStep).not.toHaveBeenCalled();
    });

    it('should scroll and focus the target element when navigating to an error', () => {
      component = initializeComponent({});
      const element = document.createElement('input');
      element.id = 'field-error-target';
      (element as any).scrollIntoView = jasmine.createSpy('scrollIntoView');
      (element as any).focus = jasmine.createSpy('focus');
      document.body.appendChild(element);

      component.navigateToErrorElement(element.id);

      expect((element as any).scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' });
      expect((element as any).focus).toHaveBeenCalled();
      document.body.removeChild(element);
    });

    it('should focus the first input when the error target is a non-focusable wrapper such as a date field', () => {
      component = initializeComponent({});
      const wrapper = document.createElement('div');
      wrapper.id = 'DateOfBirth';
      (wrapper as any).scrollIntoView = jasmine.createSpy('scrollIntoView');
      wrapper.innerHTML = '<fieldset><input type="text" id="DateOfBirth-day"><input type="text" id="DateOfBirth-month"></fieldset>';
      document.body.appendChild(wrapper);

      component.navigateToErrorElement('DateOfBirth');

      expect(document.activeElement).toBe(document.getElementById('DateOfBirth-day'));
      wrapper.remove();
    });
  });

  describe('form state helpers', () => {
    it('should record whether form values have changed', () => {
      component = initializeComponent({});

      component.applyValuesChanged(true);

      expect(component.formValuesChanged).toBe(true);
    });

    it('should treat an unfinished linked cases journey as invalid even when fields are valid', () => {
      const pageValidationServiceMock = createSpyObj<PageValidationService>('PageValidationService', ['getInvalidFields']);
      pageValidationServiceMock.getInvalidFields.and.returnValue([]);
      component = initializeComponent({ pageValidationService: pageValidationServiceMock });
      component.editForm = new FormGroup({ data: new FormGroup({}) });
      component.currentPage = new WizardPage();
      component.currentPage.case_fields = [];
      component.isLinkedCasesJourneyAtFinalStep = false;
      spyOn(component, 'isLinkedCasesJourney').and.returnValue(true);

      expect(component.currentPageIsNotValid()).toBe(true);

      component.isLinkedCasesJourneyAtFinalStep = true;
      expect(component.currentPageIsNotValid()).toBe(false);
    });

    it('should clear incomplete flag stage errors when the journey is at the end', () => {
      component = initializeComponent({});
      const flagLauncher = new FormControl('value');
      flagLauncher.setErrors({ notAllCaseFlagStagesCompleted: true });
      component.editForm = new FormGroup({
        data: new FormGroup({ flagLauncherInternal: flagLauncher })
      });
      spyOn(component, 'isAtEnd').and.returnValue(true);

      component.checkForStagesCompleted();

      expect(flagLauncher.errors).toBeNull();
    });

    it('should not patch disabled form controls from callback data', () => {
      component = initializeComponent({});
      const fieldControl = new FormControl({ value: 'original value', disabled: true });
      const formGroup = new FormGroup({
        data: new FormGroup({ field1: fieldControl })
      });

      component.updateFormControlsValue(formGroup, 'field1', 'callback value');

      expect(fieldControl.value).toBe('original value');
    });

    it('should preserve longer optional collection values already held by the form', () => {
      component = initializeComponent({});
      const collectionControl = new FormControl(['one', 'two']);
      (collectionControl as any).caseField = {
        display_context: 'OPTIONAL',
        field_type: { type: 'Collection' }
      };
      const formGroup = new FormGroup({
        data: new FormGroup({ collectionField: collectionControl })
      });

      component.updateFormControlsValue(formGroup, 'collectionField', ['one']);

      expect(collectionControl.value).toEqual(['one', 'two']);
    });

    it('should delegate event completion changes to CaseEditComponent', () => {
      const caseEdit = {
        caseDetails: { case_id: '1234567812345678' },
        onEventCanBeCompleted: jasmine.createSpy('onEventCanBeCompleted'),
        submit: jasmine.createSpy('submit')
      };
      component = initializeComponent({ caseEdit });
      component.eventTrigger = { id: 'eventId' } as CaseEventTrigger;
      component.editForm = new FormGroup({ data: new FormGroup({}) });

      component.onEventCanBeCompleted(true);

      expect(caseEdit.onEventCanBeCompleted).toHaveBeenCalledWith({
        eventTrigger: component.eventTrigger,
        eventCanBeCompleted: true,
        caseDetails: caseEdit.caseDetails,
        form: component.editForm,
        submit: caseEdit.submit,
      });
    });
  });

  describe('submit validation handling', () => {
    it('should show a next button validation error when linked cases journey is not complete', () => {
      const caseEditDataServiceMock = createSpyObj<CaseEditDataService>('CaseEditDataService', ['clearFormValidationErrors']);
      const focusServiceMock = createSpyObj<FocusService>('FocusService', ['focus']);
      const linkedCasesServiceMock = {
        casesToUnlink: [],
        isLinkedCasesEventTrigger: false,
        linkedCases: []
      };
      component = initializeComponent({
        caseEditDataService: caseEditDataServiceMock,
        fs: focusServiceMock,
        linkedCasesService: linkedCasesServiceMock
      });
      component.editForm = new FormGroup({ data: new FormGroup({}) });
      component.eventTrigger = {
        id: 'testEvent',
        case_fields: [],
        can_save_draft: false
      } as unknown as CaseEventTrigger;
      spyOn(component, 'currentPageIsNotValid').and.returnValue(true);
      spyOn(component, 'isLinkedCasesJourney').and.returnValue(true);
      spyOn(component, 'generateErrorMessage');
      spyOn(CaseEditPageComponent as any, 'scrollToTop');

      component.submit();

      expect(component.validationErrors).toEqual([
        { id: 'next-button', message: 'Please select Next to go to the next page' }
      ]);
      expect((CaseEditPageComponent as any).scrollToTop).toHaveBeenCalled();
      expect(component.generateErrorMessage).not.toHaveBeenCalled();
      expect(focusServiceMock.focus).toHaveBeenCalled();
    });

    it('should move focus to the error summary for errors added directly on submit', fakeAsync(() => {
      const caseEditDataServiceMock = createSpyObj<CaseEditDataService>('CaseEditDataService', ['clearFormValidationErrors']);
      component = initializeComponent({
        caseEditDataService: caseEditDataServiceMock,
        fs: createSpyObj<FocusService>('FocusService', ['focus']),
        linkedCasesService: { casesToUnlink: [], isLinkedCasesEventTrigger: false, linkedCases: [] }
      });
      component.editForm = new FormGroup({ data: new FormGroup({}) });
      component.eventTrigger = { id: 'testEvent', case_fields: [], can_save_draft: false } as unknown as CaseEventTrigger;
      spyOn(component, 'currentPageIsNotValid').and.returnValue(true);
      spyOn(component, 'isLinkedCasesJourney').and.returnValue(true);
      spyOn(CaseEditPageComponent as any, 'scrollToTop');
      const summary = document.createElement('div');
      summary.tabIndex = -1;
      document.body.appendChild(summary);
      (component as any).errorSummary = { nativeElement: summary };

      component.submit();
      tick();

      expect(document.activeElement).toBe(summary);
      summary.remove();
    }));
  });

  describe('error handling', () => {
    it('should reset submitting state, publish the error, map field errors, and log the failure', () => {
      const formErrorServiceMock = createSpyObj<FormErrorService>('FormErrorService', ['mapFieldErrors']);
      const caseEdit = {
        callbackErrorsSubject: new Subject<any>(),
        error: null,
        isSubmitting: true
      };
      const fieldErrors = [{ id: 'field1', message: 'Field is invalid' }];
      const error = {
        details: {
          field_errors: fieldErrors
        }
      };
      component = initializeComponent({
        caseEdit,
        formErrorService: formErrorServiceMock
      });
      component.editForm = new FormGroup({
        data: new FormGroup({ field1: new FormControl('invalid value') })
      });
      spyOn(caseEdit.callbackErrorsSubject, 'next');
      spyOn(component.callbackErrorsSubject, 'next');
      spyOn((component as any).logger, 'error');

      (component as any).handleError(error);

      expect(caseEdit.isSubmitting).toBe(false);
      expect(caseEdit.error).toBe(error);
      expect(caseEdit.callbackErrorsSubject.next).toHaveBeenCalledWith(error);
      expect(component.callbackErrorsSubject.next).toHaveBeenCalledWith(error);
      expect(formErrorServiceMock.mapFieldErrors).toHaveBeenCalledWith(
        fieldErrors,
        component.editForm.controls['data'] as FormGroup,
        'validation'
      );
      expect((component as any).logger.error).toHaveBeenCalledWith('Case edit page handled an error.', { error });
    });

    it('should not map field errors when the error has no details', () => {
      const formErrorServiceMock = createSpyObj<FormErrorService>('FormErrorService', ['mapFieldErrors']);
      const caseEdit = {
        callbackErrorsSubject: new Subject<any>(),
        error: null,
        isSubmitting: true
      };
      const error = { message: 'Callback failed' };
      component = initializeComponent({
        caseEdit,
        formErrorService: formErrorServiceMock
      });
      spyOn((component as any).logger, 'error');

      (component as any).handleError(error);

      expect(caseEdit.isSubmitting).toBe(false);
      expect(caseEdit.error).toBe(error);
      expect(formErrorServiceMock.mapFieldErrors).not.toHaveBeenCalled();
      expect((component as any).logger.error).toHaveBeenCalledWith('Case edit page handled an error.', { error });
    });
  });

  describe('updateEventTriggerCaseFields', () => {
    it('should NOT update event trigger\'s case fields as eventTrigger is null', () => {
      component = initializeComponent({});
      const caseFieldIdMock = 'bothDefendants';
      const jsonDataMock = {} as unknown as CaseEventData;
      const eventTriggerMock = null;

      component.updateEventTriggerCaseFields(caseFieldIdMock, jsonDataMock, eventTriggerMock);

      expect(eventTriggerMock).toBeNull();
    });

    it('should NOT update event trigger\'s case fields as eventTrigger has no case fields', () => {
      component = initializeComponent({});
      const caseFieldIdMock = 'bothDefendants';
      const jsonDataMock = {} as unknown as CaseEventData;
      const eventTriggerMock = { id: 'noCaseFields' } as unknown as CaseEventTrigger;

      component.updateEventTriggerCaseFields(caseFieldIdMock, jsonDataMock, eventTriggerMock);

      expect(eventTriggerMock).toEqual(jasmine.objectContaining({ id: 'noCaseFields' }));
    });

    it('should update event trigger\'s case fields value', () => {
      component = initializeComponent({});
      const caseFieldIdMock = 'bothDefendants';
      const jsonDataMock = {
        data: {
          bothDefendants: true
        }
      } as unknown as CaseEventData;
      const eventTriggerMock = {
        ['case_fields']: [
          {
            id: 'bothDefendants',
            label: 'Both Defendants',
            value: null
          }
        ],
      } as unknown as CaseEventTrigger;
      component.updateEventTriggerCaseFields(caseFieldIdMock, jsonDataMock, eventTriggerMock);

      expect(eventTriggerMock['case_fields'][0].value).toEqual(true);
    });

    it('should update event trigger\'s case fields value with jsonData\'s object', () => {
      component = initializeComponent({});
      const caseFieldIdMock = 'bothDefendants';
      const result = {
        value: true
      };
      const jsonDataMock = {
        data: {
          bothDefendants: {
            value: true
          }
        }
      } as unknown as CaseEventData;
      const eventTriggerMock = {
        ['case_fields']: [
          {
            id: 'bothDefendants',
            label: 'Both Defendants',
            value: null
          }
        ],
      } as unknown as CaseEventTrigger;
      component.updateEventTriggerCaseFields(caseFieldIdMock, jsonDataMock, eventTriggerMock);

      expect(eventTriggerMock['case_fields'][0].value).toEqual(jasmine.objectContaining(result));
    });

    it('should NOT update event trigger\'s case fields value as jsonData\'s value is null', () => {
      component = initializeComponent({});
      const caseFieldIdMock = 'bothDefendants';
      const result = {
        people: {
          value: false
        }
      };
      const jsonDataMock = {
        data: {
          bothDefendants: {
            people: {
              list: ['sample', 'sample'],
              value: null
            }
          }

        }
      } as unknown as CaseEventData;
      const eventTriggerMock = {
        ['case_fields']: [
          {
            id: 'bothDefendants',
            label: 'Both Defendants',
            value: result
          }
        ],
      } as unknown as CaseEventTrigger;
      component.updateEventTriggerCaseFields(caseFieldIdMock, jsonDataMock, eventTriggerMock);

      expect(eventTriggerMock['case_fields'][0].value).toEqual(jasmine.objectContaining(result));
    });

    it('should NOT update event trigger\'s case fields value as jsonData\'s value is undefined', () => {
      component = initializeComponent({});
      const caseFieldIdMock = 'bothDefendants';
      const result = {
        people: {
          value: false
        }
      };
      const jsonDataMock = {
        data: {
          bothDefendants: {
            people: {
              list: ['sample', 'sample']
            }
          }
        }
      } as unknown as CaseEventData;
      const eventTriggerMock = {
        ['case_fields']: [
          {
            id: 'bothDefendants',
            label: 'Both Defendants',
            value: result
          }
        ],
      } as unknown as CaseEventTrigger;
      component.updateEventTriggerCaseFields(caseFieldIdMock, jsonDataMock, eventTriggerMock);

      expect(eventTriggerMock['case_fields'][0].value).toEqual(jasmine.objectContaining(result));
    });

    it('should update event trigger\'s case fields value as jsonData\'s value is present', () => {
      component = initializeComponent({});
      const caseFieldIdMock = 'bothDefendants';
      const result = {
        people: {
          value: true
        }
      };
      const jsonDataMock = {
        data: {
          bothDefendants: result
        }
      } as unknown as CaseEventData;
      const eventTriggerMock = {
        ['case_fields']: [
          {
            id: 'bothDefendants',
            label: 'Both Defendants',
            value: {
              people: {
                value: true
              }
            }
          }
        ],
      } as unknown as CaseEventTrigger;
      component.updateEventTriggerCaseFields(caseFieldIdMock, jsonDataMock, eventTriggerMock);

      expect(eventTriggerMock['case_fields'][0].value).toEqual(jasmine.objectContaining(result));
    });

    it('should NOT update event trigger case fields when the journey contains a FlagLauncher field', () => {
      component = initializeComponent({});
      const caseFieldIdMock = 'bothDefendants';
      const originalValue = {
        people: {
          value: false
        }
      };
      const jsonDataMock = {
        data: {
          bothDefendants: {
            people: {
              value: true
            }
          }
        }
      } as unknown as CaseEventData;
      const eventTriggerMock = {
        ['case_fields']: [
          aCaseField('flagLauncher', 'flagLauncher', 'FlagLauncher', 'OPTIONAL', null),
          {
            id: 'bothDefendants',
            label: 'Both Defendants',
            value: originalValue
          }
        ],
      } as unknown as CaseEventTrigger;

      component.updateEventTriggerCaseFields(caseFieldIdMock, jsonDataMock, eventTriggerMock);

      expect(eventTriggerMock['case_fields'][1].value).toEqual(originalValue);
    });
  });
});

describe('CaseEditPageComponent - all other tests', () => {
  let de: DebugElement;
  const $SELECT_SUBMIT_BUTTON = By.css('button[type=submit]');
  const $SELECT_ERROR_SUMMARY = By.css('ccd-case-edit-generic-errors .govuk-error-summary');
  const $SELECT_ERROR_HEADING_GENERIC = By.css('.govuk-error-summary__title');
  const $SELECT_ERROR_MESSAGE_GENERIC = By.css(
    '.govuk-error-summary__body>p:first-child'
  );
  const $SELECT_ERROR_HEADING_SPECIFIC = By.css(
    '.govuk-error-summary__title'
  );
  const $SELECT_ERROR_MESSAGE_SPECIFIC = By.css(
    '.govuk-error-summary__body>p:first-child'
  );
  const $SELECT_CALLBACK_DATA_FIELD_ERROR_LIST = By.css('ccd-case-edit-generic-errors .govuk-error-summary__list');
  const $SELECT_FIRST_FIELD_ERROR = By.css('li:first-child');
  const $SELECT_SECOND_FIELD_ERROR = By.css('li:nth-child(2)');

  const ERROR_HEADING_GENERIC = 'Something went wrong';
  const ERROR_MESSAGE_GENERIC =
    'We\'re working to fix the problem. Try again shortly.';
  const ERROR_HEADING_SPECIFIC = 'The event could not be created';
  const ERROR_MESSAGE_SPECIFIC = 'There are field validation errors';

  let comp: CaseEditPageComponent;
  let fixture: ComponentFixture<CaseEditPageComponent>;
  let wizardPage = createWizardPage(
    [createCaseField('field1', 'field1Value')],
    false,
    0,
    1
  );
  const wizardPage1 = createWizardPage(
    [createCaseField('field1', 'field1Value')],
    false,
    0,
    2
  );
  const wizardPage2 = createWizardPage(
    [createCaseField('field3', 'field3Value')],
    false,
    0,
    3
  );
  wizardPage1.parsedShowCondition = ShowCondition.getInstance(null);
  wizardPage2.parsedShowCondition = ShowCondition.getInstance(null);
  const pageList = [wizardPage1, wizardPage2];
  const readOnly = new CaseField();
  const fieldTypeSanitiser = new FieldTypeSanitiser();
  const formValueService = new FormValueService(fieldTypeSanitiser);
  const formErrorService = new FormErrorService();
  const firstPage = new WizardPage();
  const caseFieldService = new CaseFieldService();
  const pageValidationService = new PageValidationService(caseFieldService);
  const fieldsUtils = new FieldsUtils();
  const validPageListCaseFieldsService = new ValidPageListCaseFieldsService(fieldsUtils);
  let route: any;
  let snapshot: any;
  const FORM_GROUP_NO_JUDICIAL_USERS = new FormGroup({
    data: new FormGroup({ field1: new FormControl('SOME_VALUE') }),
  });
  const FORM_GROUP = new FormGroup({
    data: new FormGroup({
      field1: new FormControl('SOME_VALUE'),
      judicialUserField1_judicialUserControl: new FormControl('Judicial User'),
      judicialUserField2_judicialUserControl: new FormControl('Judicial User 2'),
    }),
  });
  const WIZARD = new Wizard([wizardPage]);
  const draft = new Draft();
  draft.id = '1234abcd';
  const draftObservable = of(draft);
  let dialog: any;
  let matDialogRef: any;
  let caseEditDataService: any;
  let caseEditComponentStub: any;
  let cancelled: any;
  const caseField1 = new CaseField();
  const caseField2 = new CaseField();
  const eventData = new CaseEventData();
  let multipageComponentStateService = new MultipageComponentStateService();

  const caseEventDataPrevious: CaseEventData = {
    data: {
      field1: 'Updated value',
      judicialUserField1_judicialUserControl: 'Judicial User',
      judicialUserField2_judicialUserControl: 'Judicial User 2',
    },
    event: { id: '', summary: '', description: '' },
    event_token: '',
    ignore_warning: true,
  };

  const CASE_TYPES_2 = [
    {
      id: 'Benefit_Xui',
      name: 'Benefit_Xui',
      description: '',
      states: [],
      events: [],
    }];
  const MOCK_JURISDICTION: Jurisdiction[] = [{
    id: 'JURI_1',
    name: 'Jurisdiction 1',
    description: '',
    caseTypes: CASE_TYPES_2
  }];

  const searchService = createSpyObj<SearchService>('SearchService', ['searchCases', 'searchCasesByIds', 'search']);
  searchService.searchCasesByIds.and.returnValue(of({}));
  const jurisdictionService = createSpyObj<JurisdictionService>('JurisdictionService', ['getJurisdictions']);
  jurisdictionService.getJurisdictions.and.returnValue(of(MOCK_JURISDICTION));
  const linkedCasesService = new LinkedCasesService(jurisdictionService, searchService);
  const caseFlagStateService = new CaseFlagStateService();
  let linkedCasesServiceSpy: jasmine.SpyObj<LinkedCasesService>;
  const focusService = createSpyObj<FocusService>('FocusService', ['focus']);

  describe('Save and Resume enabled', () => {
    const eventTrigger = {
      case_fields: [caseField1],
      name: 'Test event trigger name',
      can_save_draft: true,
      id: 'c100ManageFlags'
    };
    let loadingServiceMock: LoadingService;

    beforeEach(
      waitForAsync(() => {
        firstPage.id = 'first page';
        firstPage.case_fields = [
          createCaseField('field1', 'SOME_VALUE')
        ];
        firstPage.parsedShowCondition = ShowCondition.getInstance(null);
        cancelled = createSpyObj('cancelled', ['emit']);
        caseEditComponentStub = {
          form: FORM_GROUP,
          wizard: WIZARD,
          data: '',
          eventTrigger,
          hasPrevious: () => true,
          getPage: () => firstPage,
          first: () => Promise.resolve(true),
          next: () => Promise.resolve(true),
          previous: () => Promise.resolve(true),
          cancel: () => undefined,
          cancelled,
          validate: (caseEventData: CaseEventData) => of(caseEventData),
          saveDraft: (caseEventData: CaseEventData) => draftObservable,
          caseDetails: {
            case_id: '1234567812345678',
            tabs: [],
            metadataFields: [caseField2],
          },
          getNextPage: () => null,
          callbackErrorsSubject: new Subject<any>(),
          validPageList: pageList,
          caseNotifier: createSpyObj('caseNotifier', ['removeCachedCase'])
        };
        snapshot = {
          queryParamMap: createSpyObj('queryParamMap', ['get']),
        };
        route = {
          params: of({ id: 123 }),
          snapshot,
        };

        matDialogRef = createSpyObj<MatDialogRef<SaveOrDiscardDialogComponent>>(
          'MatDialogRef',
          ['afterClosed', 'close']
        );
        dialog = createSpyObj<MatDialog>('dialog', ['open']);
        dialog.open.and.returnValue(matDialogRef);

        spyOn(caseEditComponentStub, 'next').and.returnValue(Promise.resolve(true));
        spyOn(caseEditComponentStub, 'first').and.returnValue(Promise.resolve(true));
        spyOn(caseEditComponentStub, 'previous').and.returnValue(Promise.resolve(true));

        caseEditDataService = {
          caseEventTriggerName$: of('ADD'),
          clearFormValidationErrors: createSpyObj('caseEditDataService', [
            'clearFormValidationErrors',
          ]),
          addFormValidationError: createSpyObj('caseEditDataService', [
            'addFormValidationError',
          ]),
          setCaseLinkError: createSpyObj('caseEditDataService', [
            'setCaseLinkError',
          ]),
          clearCaseLinkError: createSpyObj('caseEditDataService', [
            'clearCaseLinkError',
          ]),
          setCaseEventTriggerName: createSpyObj('caseEditDataService', [
            'setCaseEventTriggerName',
          ]),
          setCaseDetails: createSpyObj('caseEditDataService', [
            'setCaseDetails',
          ]),
          setCaseTitle: createSpyObj('caseEditDataService', [
            'setCaseTitle',
          ]),
          setCaseEditForm: createSpyObj('caseEditDataService', [
            'setCaseEditForm',
          ]),
          setTriggerSubmitEvent: createSpyObj('caseEditDataService', [
            'setTriggerSubmitEvent',
          ]),
          caseFormValidationErrors$: new BehaviorSubject<CaseEditValidationError[]>([]),
          caseEditForm$: of(caseEditComponentStub.form),
          caseIsLinkedCasesJourneyAtFinalStep$: of(false),
          caseTriggerSubmitEvent$: of(true)
        };
        loadingServiceMock = createSpyObj<LoadingService>('LoadingService', ['register', 'unregister']);
        const addressesServiceMock = jasmine.createSpyObj('addressesService', ['setMandatoryError']);
        multipageComponentStateService = new MultipageComponentStateService();

        TestBed.configureTestingModule({
          imports: [FormsModule, ReactiveFormsModule],
          declarations: [
            CaseEditPageComponent,
            CaseReferencePipe,
            CcdCaseTitlePipe,
            MockRpxTranslatePipe
          ],
          schemas: [CUSTOM_ELEMENTS_SCHEMA],
          providers: [
            { provide: FormValueService, useValue: formValueService },
            { provide: FormErrorService, useValue: formErrorService },
            { provide: CaseEditComponent, useValue: caseEditComponentStub },
            { provide: PageValidationService, useValue: pageValidationService },
            { provide: ActivatedRoute, useValue: route },
            { provide: MatDialog, useValue: dialog },
            { provide: CaseFieldService, useValue: caseFieldService },
            { provide: CaseEditDataService, useValue: caseEditDataService },
            { provide: FieldsUtils, useValue: fieldsUtils },
            PlaceholderService,
            { provide: LoadingService, useValue: loadingServiceMock },
            { provide: ValidPageListCaseFieldsService, useValue: validPageListCaseFieldsService },
            { provide: AddressesService, useValue: addressesServiceMock },
            { provide: MultipageComponentStateService, useValue: multipageComponentStateService },
            { provide: LinkedCasesService, useValue: linkedCasesService },
            { provide: CaseFlagStateService, useValue: caseFlagStateService },
            { provide: FocusService, useValue: focusService }
          ],
        }).compileComponents();
        fixture = TestBed.createComponent(CaseEditPageComponent);
        spyOn(caseEditDataService, 'setCaseEventTriggerName').and.callFake(() => { });
        spyOn(caseEditDataService, 'setCaseDetails').and.callFake(() => { });
        spyOn(caseEditDataService, 'setCaseTitle').and.callFake(() => { });
        spyOn(caseEditDataService, 'setCaseEditForm').and.callFake(() => { });
        spyOn(caseEditDataService, 'setCaseLinkError').and.callThrough();
        spyOn(caseEditDataService, 'clearFormValidationErrors').and.callFake(() => { });
        spyOn(caseEditDataService, 'setTriggerSubmitEvent').and.callFake(() => { });
        spyOn(pageValidationService, 'getInvalidFields').and.returnValue(true);
        comp = fixture.componentInstance;
        readOnly.display_context = 'READONLY';
        wizardPage = createWizardPage([
          createCaseField('field1', 'field1Value'),
        ]);
      })
    );

    it('should display a page with two columns when wizard page is multicolumn', () => {
      wizardPage.isMultiColumn = () => true;
      comp.currentPage = wizardPage;
      fixture.detectChanges();

      de = fixture.debugElement.query(By.css('#caseEditForm'));
      expect(de).toBeNull();
      de = fixture.debugElement.query(By.css('#caseEditForm1'));
      expect(de.nativeElement.textContent).toBeDefined();
      de = fixture.debugElement.query(By.css('#caseEditForm2'));
      expect(de.nativeElement.textContent).toBeDefined();
    });

    it('should display a page label in the header', () => {
      wizardPage.isMultiColumn = () => false;
      comp.currentPage = wizardPage;
      fixture.detectChanges();

      de = fixture.debugElement.query(By.css('#page-header'));
      expect(de).toBeNull(); // Header is removed
    });

    it('should display an event trigger in the header', () => {
      wizardPage.isMultiColumn = () => false;
      comp.currentPage = wizardPage;
      fixture.detectChanges();

      de = fixture.debugElement.query(By.css('#page-header'));
      expect(de).toBeNull(); // Header is removed
    });

    it('should display a page with one column when wizard page is not multicolumn', () => {
      wizardPage.isMultiColumn = () => false;
      comp.currentPage = wizardPage;
      fixture.detectChanges();

      de = fixture.debugElement.query(By.css('#caseEditForm'));
      expect(de.nativeElement.textContent).toBeDefined();
      de = fixture.debugElement.query(By.css('#caseEditForm1'));
      expect(de).toBeNull();
      de = fixture.debugElement.query(By.css('#caseEditForm2'));
      expect(de).toBeNull();
    });

    it('should init to the provided first page in event trigger', () => {
      comp.ngOnInit();
      expect(comp.currentPage).toEqual(firstPage);
    });

    it('should clear stale validation errors on init', () => {
      const staleValidationErrors = [{ id: 'field1', message: 'Stale validation error' }];
      caseEditDataService.caseFormValidationErrors$.next(staleValidationErrors);
      caseEditDataService.clearFormValidationErrors.and.callFake(() => {
        caseEditDataService.caseFormValidationErrors$.next([]);
      });

      comp.validationErrors = staleValidationErrors;
      comp.ngOnInit();

      expect(comp.validationErrors).toEqual([]);
      expect(caseEditDataService.clearFormValidationErrors).toHaveBeenCalled();
    });

    it('should clear validation errors when destroyed', () => {
      comp.validationErrors = [{ id: 'field1', message: 'Stale validation error' }];

      comp.ngOnDestroy();

      expect(comp.validationErrors).toEqual([]);
      expect(caseEditDataService.clearFormValidationErrors).toHaveBeenCalled();
    });

    it('should return true on hasPrevious check', () => {
      const errorContext = {
        ignoreWarning: true,
        triggerText: 'Some error!',
      };
      comp.callbackErrorsNotify(errorContext);
      expect(comp.caseEdit.ignoreWarning).toBeTruthy();
      expect(comp.triggerText).toEqual('Some error!');
    });

    it('should emit RESUMED_FORM_DISCARD on create event if discard triggered with no value changed', () => {
      comp.eventTrigger = eventTrigger as CaseEventTrigger;
      wizardPage.isMultiColumn = () => false;
      comp.currentPage = wizardPage;
      snapshot.queryParamMap.get.and.callFake((key) => {
        // tslint:disable-next-line: switch-default
        switch (key) {
          case CaseEditComponent.ORIGIN_QUERY_PARAM:
            return 'viewDraft';
        }
      });

      fixture.detectChanges();
      comp.formValuesChanged = false;
      comp.cancel();

      expect(cancelled.emit).toHaveBeenCalledWith({
        status: CaseEditPageText.RESUMED_FORM_DISCARD,
      });
    });

    it('should emit NEW_FORM_DISCARD on create case if discard triggered with no value changed', () => {
      wizardPage.isMultiColumn = () => false;
      comp.eventTrigger = eventTrigger as CaseEventTrigger;
      comp.currentPage = wizardPage;

      fixture.detectChanges();
      comp.formValuesChanged = false;
      comp.cancel();

      expect(cancelled.emit).toHaveBeenCalledWith({
        status: CaseEditPageText.NEW_FORM_DISCARD,
      });
    });

    it('should emit RESUMED_FORM_DISCARD on create event if discard triggered with value changed', () => {
      wizardPage.isMultiColumn = () => false;
      comp.currentPage = wizardPage;
      snapshot.queryParamMap.get.and.callFake((key) => {
        // tslint:disable-next-line: switch-default
        switch (key) {
          case CaseEditComponent.ORIGIN_QUERY_PARAM:
            return 'viewDraft';
        }
      });

      matDialogRef.afterClosed.and.returnValue(of('Discard'));
      fixture.detectChanges();
      comp.formValuesChanged = true;
      comp.cancel();

      expect(cancelled.emit).toHaveBeenCalledWith({
        status: CaseEditPageText.RESUMED_FORM_DISCARD,
      });
    });

    it('should emit NEW_FORM_DISCARD on create case if discard triggered with value changed', () => {
      wizardPage.isMultiColumn = () => false;
      comp.eventTrigger = eventTrigger as CaseEventTrigger;
      comp.currentPage = wizardPage;

      matDialogRef.afterClosed.and.returnValue(of('Discard'));
      fixture.detectChanges();
      comp.formValuesChanged = true;
      comp.cancel();

      expect(cancelled.emit).toHaveBeenCalledWith({
        status: CaseEditPageText.NEW_FORM_DISCARD,
      });
    });

    it('should emit RESUMED_FORM_SAVE on create event if save triggered with value changed', () => {
      wizardPage.isMultiColumn = () => false;
      comp.eventTrigger = eventTrigger as CaseEventTrigger;
      comp.currentPage = wizardPage;
      snapshot.queryParamMap.get.and.callFake((key) => {
        // tslint:disable-next-line: switch-default
        switch (key) {
          case CaseEditComponent.ORIGIN_QUERY_PARAM:
            return 'viewDraft';
        }
      });

      matDialogRef.afterClosed.and.returnValue(of('Save'));
      fixture.detectChanges();
      comp.formValuesChanged = true;
      comp.cancel();

      expect(cancelled.emit).toHaveBeenCalledWith({
        status: CaseEditPageText.RESUMED_FORM_SAVE,
        data: {
          data: {
            field1: 'SOME_VALUE',
            judicialUserField1_judicialUserControl: 'Judicial User',
            judicialUserField2_judicialUserControl: 'Judicial User 2',
          },
        },
      });
    });

    it('should emit NEW_FORM_SAVE on create case if save triggered with value changed', () => {
      wizardPage.isMultiColumn = () => false;
      comp.currentPage = wizardPage;

      matDialogRef.afterClosed.and.returnValue(of('Save'));
      fixture.detectChanges();
      comp.formValuesChanged = true;
      comp.cancel();

      expect(cancelled.emit).toHaveBeenCalledWith({
        status: CaseEditPageText.NEW_FORM_SAVE,
        data: {
          data: {
            field1: 'SOME_VALUE',
            judicialUserField1_judicialUserControl: 'Judicial User',
            judicialUserField2_judicialUserControl: 'Judicial User 2',
          },
        },
      });
    });

    it('should delegate first calls to caseEditComponent', () => {
      wizardPage.isMultiColumn = () => false;
      comp.currentPage = wizardPage;
      fixture.detectChanges();
      comp.first();
      expect(caseEditComponentStub.first).toHaveBeenCalled();
    });

    it('should delegate next calls to caseEditComponent', () => {
      wizardPage.isMultiColumn = () => false;
      comp.currentPage = wizardPage;
      fixture.detectChanges();
      comp.next();
      expect(caseEditComponentStub.next).toHaveBeenCalled();
    });

    it('should delegate prev calls to caseEditComponent', () => {
      wizardPage.isMultiColumn = () => false;
      comp.currentPage = wizardPage;
      fixture.detectChanges();
      comp.previous();
      expect(caseEditComponentStub.previous).toHaveBeenCalled();
    });

    it('should allow empty values when field is OPTIONAL', () => {
      wizardPage.case_fields.push(
        aCaseField('fieldX', 'fieldX', 'Text', 'OPTIONAL', null)
      );
      wizardPage.isMultiColumn = () => false;
      comp.currentPage = wizardPage;
      fixture.detectChanges();
      expect(comp.currentPageIsNotValid()).toBeFalsy();
    });

    it('should return "Return to case list" as cancel button text if save and resume enabled for event', () => {
      wizardPage.isMultiColumn = () => true;
      comp.currentPage = wizardPage;
      fixture.detectChanges();

      const cancelText = comp.getCancelText();

      expect(cancelText).toEqual('Return to case list');
    });

    it('should init case fields to the event case fields when case details are not available', () => {
      caseEditComponentStub.caseDetails = null;
      comp.ngOnInit();
      expect(comp.caseFields).toEqual([caseField1]);
    });

    it('should init case fields to the provided case view fields', () => {
      comp.ngOnInit();
      expect(comp.caseFields).toEqual([caseField2]);
    });

    it('should unsubscribe from any Observables when the component is destroyed', () => {
      comp.ngOnInit();
      spyOn(comp.routeParamsSub, 'unsubscribe');
      spyOn(comp.caseEditFormSub, 'unsubscribe');
      spyOn(comp.caseIsLinkedCasesJourneyAtFinalStepSub, 'unsubscribe');
      spyOn(comp.caseTriggerSubmitEventSub, 'unsubscribe');
      spyOn(comp.validateSub, 'unsubscribe');
      spyOn(comp.saveDraftSub, 'unsubscribe');
      spyOn(comp.caseFormValidationErrorsSub, 'unsubscribe');
      expect(comp.routeParamsSub).toBeTruthy();
      expect(comp.caseEditFormSub).toBeTruthy();
      expect(comp.caseIsLinkedCasesJourneyAtFinalStepSub).toBeTruthy();
      expect(comp.caseTriggerSubmitEventSub).toBeTruthy();
      expect(comp.validateSub).toBeTruthy();
      expect(comp.saveDraftSub).toBeTruthy();
      expect(comp.caseFormValidationErrorsSub).toBeTruthy();
      comp.ngOnDestroy();
      expect(comp.routeParamsSub.unsubscribe).toHaveBeenCalled();
      expect(comp.caseEditFormSub.unsubscribe).toHaveBeenCalled();
      expect(comp.caseIsLinkedCasesJourneyAtFinalStepSub.unsubscribe).toHaveBeenCalled();
      expect(comp.caseTriggerSubmitEventSub.unsubscribe).toHaveBeenCalled();
      expect(comp.validateSub.unsubscribe).toHaveBeenCalled();
      expect(comp.saveDraftSub.unsubscribe).toHaveBeenCalled();
      expect(comp.caseFormValidationErrorsSub.unsubscribe).toHaveBeenCalled();
    });

    it('should set the fieldStateToNavigate and lastPageFieldState when conditions are met', () => {
      caseFlagStateService.fieldStateToNavigate = 0;
      spyOn(multipageComponentStateService, 'getJourneyCollection').and.returnValue([{ journeyPageNumber: 3 }]);
      comp.ngOnInit();
      expect(caseFlagStateService.fieldStateToNavigate).toEqual(3);
      expect(caseFlagStateService.lastPageFieldState).toEqual(3);
    });

    it('should remove any unsubmitted data on cancel', () => {
      comp.eventTrigger = eventTrigger as CaseEventTrigger;
      comp.currentPage = wizardPage;
      comp.caseEdit.caseDetails.tabs = [{
        id: '123',
        fields: [
          {
            id: 'caseLinks',
            formatted_value: [
              { value: { CaseReference: 'REF1' } }
            ],
            value: [
              { value: { CaseReference: 'REF1' } },
              { value: { CaseReference: 'REF2' } }
            ]
          }
        ]
      }] as CaseTab[];
      linkedCasesServiceSpy = TestBed.inject(LinkedCasesService) as jasmine.SpyObj<LinkedCasesService>;
      spyOn(comp, 'isLinkedCasesJourney').and.returnValues(true);
      linkedCasesService.initialCaseLinkRefs = ['REF1', 'REF2'];
      comp.cancel();
      expect(comp.caseEdit.caseDetails.tabs[0].fields[0].value).toEqual([{ 'value': { 'CaseReference': 'REF1' } }]);
      expect(caseEditComponentStub.caseNotifier.removeCachedCase).toHaveBeenCalled();
    });
  });

  describe('Save and Resume disabled', () => {
    let loadingServiceMock: jasmine.SpyObj<LoadingService>;

    beforeEach(
      waitForAsync(() => {
        firstPage.id = 'first page';
        firstPage.case_fields = [
          createCaseField('field1', 'SOME_VALUE')
        ];
        cancelled = createSpyObj('cancelled', ['emit']);
        caseEditComponentStub = {
          form: FORM_GROUP,
          wizard: WIZARD,
          data: '',
          eventTrigger: {
            case_fields: [],
            name: 'Test event trigger name',
            can_save_draft: false,
          },
          hasPrevious: () => true,
          getPage: () => firstPage,
          first: () => Promise.resolve(true),
          next: () => Promise.resolve(true),
          previous: () => Promise.resolve(true),
          cancel: () => undefined,
          cancelled,
          validate: (caseEventData: CaseEventData) => of(caseEventData),
          saveDraft: (caseEventData: CaseEventData) => draftObservable,
          caseDetails: {
            case_id: '1234567812345678',
            tabs: [],
            metadataFields: [],
          },
          getNextPage: () => null,
          callbackErrorsSubject: new Subject<any>(),
          validPageList: pageList,
          caseNotifier: createSpyObj('caseNotifier', ['removeCachedCase'])
        };
        snapshot = {
          queryParamMap: createSpyObj('queryParamMap', ['get']),
        };
        route = {
          params: of({ id: 123 }),
          snapshot,
        };

        matDialogRef = createSpyObj<MatDialogRef<SaveOrDiscardDialogComponent>>(
          'MatDialogRef',
          ['afterClosed', 'close']
        );
        dialog = createSpyObj<MatDialog>('dialog', ['open']);
        dialog.open.and.returnValue(matDialogRef);

        spyOn(caseEditComponentStub, 'first').and.returnValue(Promise.resolve(true));
        spyOn(caseEditComponentStub, 'next').and.returnValue(Promise.resolve(true));
        spyOn(caseEditComponentStub, 'previous').and.returnValue(Promise.resolve(true));

        caseEditDataService = {
          caseEventTriggerName$: of('ADD'),
          clearFormValidationErrors: createSpyObj('caseEditDataService', [
            'clearFormValidationErrors',
          ]),
          addFormValidationError: createSpyObj('caseEditDataService', [
            'addFormValidationError',
          ]),
          setCaseLinkError: createSpyObj('caseEditDataService', [
            'setCaseLinkError',
          ]),
          clearCaseLinkError: createSpyObj('caseEditDataService', [
            'clearCaseLinkError',
          ]),
          setCaseEventTriggerName: createSpyObj('caseEditDataService', [
            'setCaseEventTriggerName',
          ]),
          setCaseDetails: createSpyObj('caseEditDataService', [
            'setCaseDetails',
          ]),
          setCaseTitle: createSpyObj('caseEditDataService', [
            'setCaseTitle',
          ]),
          setCaseEditForm: createSpyObj('caseEditDataService', [
            'setCaseEditForm',
          ]),
          setTriggerSubmitEvent: createSpyObj('caseEditDataService', [
            'setTriggerSubmitEvent',
          ]),
          caseFormValidationErrors$: new BehaviorSubject<CaseEditValidationError[]>([]),
          caseEditForm$: of(caseEditComponentStub.form),
          caseIsLinkedCasesJourneyAtFinalStep$: of(false),
          caseTriggerSubmitEvent$: of(true)
        };

        loadingServiceMock = createSpyObj<LoadingService>('LoadingService', ['register', 'unregister']);
        const addressesServiceMock = jasmine.createSpyObj('addressesService', ['setMandatoryError']);

        const focusService = createSpyObj<FocusService>('FocusService', ['focus']);

        TestBed.configureTestingModule({
          declarations: [
            CaseEditPageComponent,
            CaseReferencePipe,
            CcdCaseTitlePipe,
            MockRpxTranslatePipe
          ],
          schemas: [CUSTOM_ELEMENTS_SCHEMA],
          providers: [
            { provide: FormValueService, useValue: formValueService },
            { provide: FormErrorService, useValue: formErrorService },
            { provide: CaseEditComponent, useValue: caseEditComponentStub },
            { provide: PageValidationService, useValue: pageValidationService },
            { provide: ActivatedRoute, useValue: route },
            { provide: MatDialog, useValue: dialog },
            { provide: CaseFieldService, useValue: caseFieldService },
            { provide: CaseEditDataService, useValue: caseEditDataService },
            { provide: FieldsUtils, useValue: fieldsUtils },
            PlaceholderService,
            { provide: LoadingService, useValue: loadingServiceMock },
            { provide: ValidPageListCaseFieldsService, useValue: validPageListCaseFieldsService },
            { provide: AddressesService, useValue: addressesServiceMock },
            { provide: LinkedCasesService, useValue: linkedCasesService },
            { provide: CaseFlagStateService, useValue: caseFlagStateService },
            { provide: FocusService, useValue: focusService }
          ],
        }).compileComponents();
      })
    );

    beforeEach(() => {
      fixture = TestBed.createComponent(CaseEditPageComponent);
      spyOn(caseEditDataService, 'setCaseEventTriggerName').and.callFake(() => { });
      spyOn(caseEditDataService, 'setCaseDetails').and.callFake(() => { });
      spyOn(caseEditDataService, 'setCaseTitle').and.callFake(() => { });
      spyOn(caseEditDataService, 'setCaseEditForm').and.callFake(() => { });
      spyOn(caseEditDataService, 'setCaseLinkError').and.callThrough();
      spyOn(caseEditDataService, 'clearFormValidationErrors').and.callFake(() => { });
      spyOn(caseEditDataService, 'setTriggerSubmitEvent').and.callFake(() => { });
      comp = fixture.componentInstance;
      readOnly.display_context = 'READONLY';
      wizardPage = createWizardPage(
        [createCaseField('field1', 'field1Value')],
        true
      );
      comp.currentPage = wizardPage;
    });

    it('should return "Cancel" as cancel button text if save and resume not enabled for event', () => {
      fixture.detectChanges();

      const cancelText = comp.getCancelText();

      expect(cancelText).toEqual('Cancel');
    });

    it('should emit cancelled with no event if save and resume not enabled', () => {
      fixture.detectChanges();

      comp.cancel();

      expect(cancelled.emit).toHaveBeenCalled();
      expect(cancelled.emit).not.toHaveBeenCalledWith({
        status: CaseEditPageText.RESUMED_FORM_DISCARD,
      });
      expect(cancelled.emit).not.toHaveBeenCalledWith({
        status: CaseEditPageText.NEW_FORM_DISCARD,
      });
      expect(cancelled.emit).not.toHaveBeenCalledWith({
        status: CaseEditPageText.RESUMED_FORM_SAVE,
      });
      expect(cancelled.emit).not.toHaveBeenCalledWith({
        status: CaseEditPageText.NEW_FORM_SAVE,
      });
      expect(caseEditComponentStub.caseNotifier.removeCachedCase).toHaveBeenCalled();
    });

    it('should use the end button label on the final page when summary page is hidden', () => {
      caseEditComponentStub.eventTrigger.show_summary = false;
      caseEditComponentStub.eventTrigger.end_button_label = CaseEditPageText.TRIGGER_TEXT_SAVE;

      fixture.detectChanges();

      const button = fixture.debugElement.query($SELECT_SUBMIT_BUTTON);
      expect(button.nativeElement.textContent.trim()).toEqual(CaseEditPageText.TRIGGER_TEXT_SAVE);
    });

    it('should use Submit on the final page when summary page is hidden and end button label is not set', () => {
      caseEditComponentStub.eventTrigger.show_summary = false;

      fixture.detectChanges();

      const button = fixture.debugElement.query($SELECT_SUBMIT_BUTTON);
      expect(button.nativeElement.textContent.trim()).toEqual('Submit');
    });
  });

  describe('updateFormData - should set data', () => {
    const eventTrigger: CaseEventTrigger = {
      id: 'someId',
      name: 'Test event trigger name',
      case_fields: [createCaseField('field1', 'oldValue')],
      event_token: 'Test event token',
      can_save_draft: false,
      wizard_pages: WIZARD.pages,

      hasFields: () => true,
      hasPages: () => true,
    };
    let loadingServiceMock: jasmine.SpyObj<LoadingService>;

    const formGroup: FormGroup = new FormGroup({
      data: new FormGroup({ field1: new FormControl('SOME_VALUE') }),
    });

    beforeEach(
      waitForAsync(() => {
        firstPage.id = 'first page';

        caseEditComponentStub = {
          form: formGroup,
          wizard: WIZARD,
          data: '',
          eventTrigger,
          hasPrevious: () => true,
          getPage: () => firstPage,
          first: () => Promise.resolve(true),
          next: () => Promise.resolve(true),
          previous: () => Promise.resolve(true),
          cancel: () => undefined,
          cancelled,
          validate: (caseEventData: CaseEventData) => of(caseEventData),
          saveDraft: (caseEventData: CaseEventData) => draftObservable,
          caseDetails: {
            case_id: '1234567812345678',
            tabs: [],
            metadataFields: [],
            state: {
              id: 'incompleteApplication',
              name: 'Incomplete Application',
              title_display: '# 1234567812345678: test',
            },
          },
          getNextPage: () => null,
          validPageList: pageList
        };

        route = {
          params: of({ id: 123 }),
          snapshot,
        };

        caseEditDataService = {
          caseEventTriggerName$: of('ADD'),
          clearFormValidationErrors: createSpyObj('caseEditDataService', [
            'clearFormValidationErrors',
          ]),
          addFormValidationError: createSpyObj('caseEditDataService', [
            'addFormValidationError',
          ]),
          setCaseLinkError: createSpyObj('caseEditDataService', [
            'setCaseLinkError',
          ]),
          clearCaseLinkError: createSpyObj('caseEditDataService', [
            'clearCaseLinkError',
          ]),
          setCaseEventTriggerName: createSpyObj('caseEditDataService', [
            'setCaseEventTriggerName',
          ]),
          setCaseDetails: createSpyObj('caseEditDataService', [
            'setCaseDetails',
          ]),
          setCaseTitle: createSpyObj('caseEditDataService', [
            'setCaseTitle',
          ]),
          setCaseEditForm: createSpyObj('caseEditDataService', [
            'setCaseEditForm',
          ]),
          setTriggerSubmitEvent: createSpyObj('caseEditDataService', [
            'setTriggerSubmitEvent',
          ]),
          caseFormValidationErrors$: new BehaviorSubject<CaseEditValidationError[]>([]),
          caseEditForm$: of(caseEditComponentStub.form),
          caseIsLinkedCasesJourneyAtFinalStep$: of(false),
          caseTriggerSubmitEvent$: of(true)
        };

        loadingServiceMock = createSpyObj<LoadingService>('LoadingService', ['register', 'unregister']);
        const addressesServiceMock = jasmine.createSpyObj('addressesService', ['setMandatoryError']);

        const focusService = createSpyObj<FocusService>('FocusService', ['focus']);

        TestBed.configureTestingModule({
          declarations: [
            CaseEditPageComponent,
            CaseReferencePipe,
            CcdCaseTitlePipe,
            MockRpxTranslatePipe
          ],
          schemas: [CUSTOM_ELEMENTS_SCHEMA],
          providers: [
            { provide: FormValueService, useValue: formValueService },
            { provide: FormErrorService, useValue: formErrorService },
            { provide: CaseEditComponent, useValue: caseEditComponentStub },
            { provide: PageValidationService, useValue: pageValidationService },
            { provide: ActivatedRoute, useValue: route },
            { provide: MatDialog, useValue: dialog },
            { provide: CaseFieldService, useValue: caseFieldService },
            { provide: CaseEditDataService, useValue: caseEditDataService },
            { provide: FieldsUtils, useValue: fieldsUtils },
            PlaceholderService,
            { provide: LoadingService, useValue: loadingServiceMock },
            { provide: ValidPageListCaseFieldsService, useValue: validPageListCaseFieldsService },
            { provide: AddressesService, useValue: addressesServiceMock },
            { provide: LinkedCasesService, useValue: linkedCasesService },
            { provide: CaseFlagStateService, useValue: caseFlagStateService },
            { provide: FocusService, useValue: focusService }
          ],
        }).compileComponents();
      })
    );

    beforeEach(() => {
      fixture = TestBed.createComponent(CaseEditPageComponent);
      comp = fixture.componentInstance;

      wizardPage = createWizardPage([createCaseField('field1', 'field1Value')]);
      comp.currentPage = wizardPage;
      comp.wizard = new Wizard([wizardPage]);
      comp.editForm = FORM_GROUP;
      spyOn(caseEditDataService, 'setCaseEventTriggerName').and.callFake(() => { });
      spyOn(caseEditDataService, 'setCaseDetails').and.callFake(() => { });
      spyOn(caseEditDataService, 'setCaseTitle').and.callFake(() => { });
      spyOn(caseEditDataService, 'setCaseEditForm').and.callFake(() => { });
      spyOn(caseEditDataService, 'setCaseLinkError').and.callThrough();
      spyOn(caseEditDataService, 'clearFormValidationErrors').and.callFake(() => { });
      spyOn(caseEditDataService, 'setTriggerSubmitEvent').and.callFake(() => { });
      fixture.detectChanges();
    });

    it('should update CaseEventTrigger field value from the MidEvent callback', () => {
      const id = 'field1';
      const updatedValue = 'Updated value';
      const jsonData: CaseEventData = {
        data: {
          field1: updatedValue,
        },
        event: { id: '', summary: '', description: '' },
        event_token: '',
        ignore_warning: true,
      };
      comp.updateFormData(jsonData);

      fixture.detectChanges();

      expect(
        eventTrigger.case_fields.filter((element) => element.id === id).pop()
          .value
      ).toBe(updatedValue);
    });

    it('should show valid title on the page', () => {
      wizardPage.isMultiColumn = () => true;
      fixture.detectChanges();
      const title = comp.getCaseTitle();
      expect(title).toEqual('# 1234567812345678: test');
    });

    it('should demote a level 1 markdown heading in the case title to level 2', () => {
      expect(comp.demoteCaseTitleHeadingLevel('# 1234567812345678: test')).toEqual('## 1234567812345678: test');
    });

    it('should not alter a case title that is already below level 1', () => {
      expect(comp.demoteCaseTitleHeadingLevel('## 1234567812345678: test')).toEqual('## 1234567812345678: test');
    });

    it('should not alter a case title with no markdown heading', () => {
      expect(comp.demoteCaseTitleHeadingLevel('1234567812345678: test')).toEqual('1234567812345678: test');
    });

    it('should return an empty/falsy case title unchanged', () => {
      expect(comp.demoteCaseTitleHeadingLevel('')).toEqual('');
    });
  });

  describe('submit the form', () => {
    const loadingServiceMock = jasmine.createSpyObj('loadingService', ['register', 'unregister']);
    const addressesServiceMock = jasmine.createSpyObj('addressesService', ['setMandatoryError']);
    const formBuilder = new FormBuilder();

    beforeEach(
      waitForAsync(() => {
        firstPage.id = 'first page';
        cancelled = createSpyObj('cancelled', ['emit']);
        const validateResult = {
          data: {
            field1: 'EX12345678',
          },
        };

        const caseFields: CaseField[] = [
          createCaseField('field1', 'field1Value'),
        ];

        caseEditComponentStub = {
          form: FORM_GROUP,
          wizard: WIZARD,
          data: '',
          eventTrigger: {
            case_fields: caseFields,
            name: 'Test event trigger name',
            can_save_draft: true,
            event_token: 'Token'
          },
          hasPrevious: () => true,
          getPage: () => firstPage,
          first: () => Promise.resolve(true),
          next: () => Promise.resolve(true),
          previous: () => Promise.resolve(true),
          cancel: () => undefined,
          cancelled,
          validate: (caseEventData: CaseEventData, pageId: string) => of(caseEventData),
          saveDraft: (caseEventData: CaseEventData) => draftObservable,
          caseDetails: {
            case_id: '1234567812345678',
            tabs: [],
            metadataFields: [caseField2],
          },
          getNextPage: () => null,
          callbackErrorsSubject: new Subject<any>(),
          ignoreWarning: true,
          validPageList: pageList
        };
        snapshot = {
          queryParamMap: createSpyObj('queryParamMap', ['get']),
        };
        route = {
          params: of({ id: 123 }),
          snapshot,
        };

        matDialogRef = createSpyObj<MatDialogRef<SaveOrDiscardDialogComponent>>(
          'MatDialogRef',
          ['afterClosed', 'close']
        );
        dialog = createSpyObj<MatDialog>('dialog', ['open']);
        dialog.open.and.returnValue(matDialogRef);

        spyOn(caseEditComponentStub, 'first').and.returnValue(Promise.resolve(true));
        spyOn(caseEditComponentStub, 'next').and.returnValue(Promise.resolve(true));
        spyOn(caseEditComponentStub, 'previous').and.returnValue(Promise.resolve(true));
        spyOn(caseEditComponentStub, 'validate').and.returnValue(
          of(validateResult)
        );
        spyOn(formValueService, 'sanitise').and.returnValue(eventData);
        spyOn(formValueService, 'sanitiseDynamicLists').and.returnValue(
          eventData
        );
        spyOn(formValueService, 'removeUnnecessaryFields');
        spyOn(validPageListCaseFieldsService, 'deleteNonValidatedFields');

        caseEditDataService = createSpyObj('caseEditDataService',
          [
            'setCaseEditForm',
            'setCaseDetails',
            'setCaseEventTriggerName',
            'setCaseLinkError',
            'clearCaseLinkError',
            'clearFormValidationErrors',
            'addFormValidationError',
            'setCaseTitle',
            'setTriggerSubmitEvent',
            'getNextPage'
          ]
        );
        caseEditDataService.caseTriggerSubmitEvent$ = of(true);
        caseEditDataService.caseFormValidationErrors$ = new BehaviorSubject<CaseEditValidationError[]>([]);
        caseEditDataService.caseEditForm$ = of(caseEditComponentStub.form);
        caseEditDataService.caseIsLinkedCasesJourneyAtFinalStep$ = of(false);

        const focusService = createSpyObj<FocusService>('FocusService', ['focus']);

        TestBed.configureTestingModule({
          declarations: [
            CaseEditPageComponent,
            FieldsFilterPipe,
            CcdPageFieldsPipe,
            CcdCYAPageLabelFilterPipe,
            CaseReferencePipe,
            CcdCaseTitlePipe,
            CaseEditGenericErrorsComponent,
            MockRpxTranslatePipe
          ],
          schemas: [CUSTOM_ELEMENTS_SCHEMA],
          providers: [
            { provide: FormValueService, useValue: formValueService },
            { provide: FormErrorService, useValue: formErrorService },
            { provide: CaseEditComponent, useValue: caseEditComponentStub },
            { provide: PageValidationService, useValue: pageValidationService },
            { provide: ActivatedRoute, useValue: route },
            { provide: MatDialog, useValue: dialog },
            { provide: CaseFieldService, useValue: caseFieldService },
            { provide: CaseEditDataService, useValue: caseEditDataService },
            { provide: FieldsUtils, useValue: fieldsUtils },
            PlaceholderService,
            { provide: LoadingService, useValue: loadingServiceMock },
            { provide: ValidPageListCaseFieldsService, useValue: validPageListCaseFieldsService },
            { provide: AddressesService, useValue: addressesServiceMock },
            { provide: LinkedCasesService, useValue: linkedCasesService },
            { provide: CaseFlagStateService, useValue: caseFlagStateService },
            { provide: FocusService, useValue: focusService }
          ],
        }).compileComponents();
      })
    );

    beforeEach(() => {
      fixture = TestBed.createComponent(CaseEditPageComponent);
      comp = fixture.componentInstance;

      wizardPage = createWizardPage(
        [
          createCaseField('field1', 'field1Value'),
          aCaseField('judicialUserField1', 'judicialUser1', 'JudicialUser', 'OPTIONAL', null),
          aCaseField('judicialUserField2', 'judicialUser2', 'JudicialUser', 'OPTIONAL', null),
          aCaseField('staffUserField', 'staffUser', 'StaffUser', 'OPTIONAL', null),
        ],
        false,
        0,
        2
      );
      comp.wizard = new Wizard([wizardPage]);
      // Rebuild the FORM_GROUP object before use because it gets modified by the "should call validate" test
      (FORM_GROUP.get('data') as FormGroup).setControl(
        'judicialUserField1_judicialUserControl', new FormControl('Judicial User'));
      (FORM_GROUP.get('data') as FormGroup).setControl(
        'judicialUserField2_judicialUserControl', new FormControl('Judicial User 2'));
      (FORM_GROUP.get('data') as FormGroup).setControl(
        'staffUserField_staffUserControl', new FormControl('Staff User'));
      comp.editForm = FORM_GROUP;
      comp.currentPage = wizardPage;

      de = fixture.debugElement;
      spyOn(comp, 'submit').and.callThrough();
      spyOn(comp, 'buildCaseEventData').and.callThrough();
      spyOn(comp, 'next').and.callThrough();
    });

    it('should call validate', async () => {
      const ignoreWarningOriginalValue = comp.caseEdit.ignoreWarning;
      expect(eventData.case_reference).toBeUndefined();
      expect(loadingServiceMock.register).not.toHaveBeenCalled();

      // Calling ngOnInit() calls submit(), which in turn calls buildCaseEventData(), loadingService.register() and
      // CaseEditComponent.validate(). The validate() function calls saveDraft() and next(), and next() calls
      // resetErrors(). This resets properties on CaseEditComponent: error, ignoreWarning, and callbackErrorsSubject
      // to null, false, and next(null) respectively
      comp.ngOnInit();

      expect(comp.submit).toHaveBeenCalled();
      expect(comp.buildCaseEventData).toHaveBeenCalled();
      expect(formValueService.sanitiseDynamicLists).toHaveBeenCalled();
      expect(formValueService.sanitise).toHaveBeenCalled();
      expect(formValueService.removeUnnecessaryFields).toHaveBeenCalled();
      expect(loadingServiceMock.register).toHaveBeenCalled();
      expect(validPageListCaseFieldsService.deleteNonValidatedFields).toHaveBeenCalled();

      fixture.whenStable().then(() => {
        expect(comp.caseEdit.eventTrigger.case_id).toEqual(DRAFT_PREFIX + draft.id);
        expect(eventData.case_reference).toEqual(caseEditComponentStub.caseDetails.case_id);
        expect(caseEditComponentStub.validate).toHaveBeenCalledWith(eventData, wizardPage.id);
        expect(loadingServiceMock.unregister).toHaveBeenCalled();
        expect(comp.next).toHaveBeenCalled();

        // TODO: Figure out what on Earth is going on with these unit tests as there seems
        // to be no way to affect eventData with the current configuration.
        // I will likely create an additional unit test for the buildCaseEventData method.
        // expect(eventData.event_data).toEqual(FORM_GROUP.value.data);
        // expect(eventData.data).toEqual(FORM_GROUP.value.data);

        // At this point, caseEdit.ignoreWarning will have been reset to false by resetErrors(); check against its
        // original value
        expect(eventData.ignore_warning).toEqual(ignoreWarningOriginalValue);
        expect(eventData.event_token).toEqual(comp.eventTrigger.event_token);
        expect(comp.caseEdit.error).toBeNull();
        expect(comp.caseEdit.ignoreWarning).toBe(false);

        // Autocomplete user FormControls should have been removed, leaving just the case-data FormControl.
        const formControlKeys = Object.keys((comp.editForm.get('data') as FormGroup).controls);
        const formControlKeysWithJudicialUsers = Object.keys((FORM_GROUP.get('data') as FormGroup).controls);
        expect(formControlKeys.length).toBe(1);
        expect(formControlKeys.includes(formControlKeysWithJudicialUsers[0])).toBe(true);
        expect(formControlKeys.includes(formControlKeysWithJudicialUsers[1])).toBe(false);
        expect(formControlKeys.includes(formControlKeysWithJudicialUsers[2])).toBe(false);
        expect(formControlKeys.includes(formControlKeysWithJudicialUsers[3])).toBe(false);
      });
    });

    it('should display generic error heading and message when form error is set but no callback errors, warnings, or error details', () => {
      // This tests CaseEditGenericErrorsComponent
      spyOn(pageValidationService, 'getInvalidFields').and.returnValue([{
        id: 'caseFieldIssue',
        label: 'Case Field',
        value: null
      }]);
      comp.caseEdit.error = {
        status: 200,
        callbackErrors: null,
        callbackWarnings: null,
        details: null,
      } as HttpError;

      fixture.detectChanges();
      expect(comp.submit).toHaveBeenCalled();
      expect(comp.currentPageIsNotValid()).toBe(true);
      const error = de.query($SELECT_ERROR_SUMMARY);
      expect(error).toBeTruthy();

      const errorHeading = error.query($SELECT_ERROR_HEADING_GENERIC);
      expect(text(errorHeading)).toBe(ERROR_HEADING_GENERIC);

      const errorMessage = error.query($SELECT_ERROR_MESSAGE_GENERIC);
      expect(text(errorMessage)).toBe(ERROR_MESSAGE_GENERIC);

      // The page is not valid, so the editForm FormGroup should retain all autocomplete user FormControls because
      // their removal is not triggered
      const formControlKeys = Object.keys((comp.editForm.get('data') as FormGroup).controls);
      const formControlKeysWithJudicialUsers = Object.keys((FORM_GROUP.get('data') as FormGroup).controls);
      expect(formControlKeys.length).toBe(4);
      expect(formControlKeys.includes(formControlKeysWithJudicialUsers[0])).toBe(true);
      expect(formControlKeys.includes(formControlKeysWithJudicialUsers[1])).toBe(true);
      expect(formControlKeys.includes(formControlKeysWithJudicialUsers[2])).toBe(true);
      expect(formControlKeys.includes(formControlKeysWithJudicialUsers[3])).toBe(true);
    });

    it('should display specific error heading and message, and callback data field validation errors (if any)', () => {
      // This tests CaseEditGenericErrorsComponent
      spyOn(pageValidationService, 'getInvalidFields').and.returnValue([{
        id: 'caseFieldIssue',
        label: 'Case Field',
        value: null
      }]);
      comp.caseEdit.error = {
        status: 422,
        callbackErrors: null,
        callbackWarnings: null,
        details: {
          field_errors: [
            {
              message: 'First field error',
            },
            {
              message: 'Second field error',
            },
          ],
        },
        message: 'There are field validation errors',
      } as HttpError;

      fixture.detectChanges();
      expect(comp.submit).toHaveBeenCalled();
      expect(comp.currentPageIsNotValid()).toBe(true);
      const error = de.query($SELECT_ERROR_SUMMARY);
      expect(error).toBeTruthy();

      const errorHeading = error.query($SELECT_ERROR_HEADING_SPECIFIC);
      expect(text(errorHeading)).toBe(ERROR_HEADING_SPECIFIC);

      const errorMessage = error.query($SELECT_ERROR_MESSAGE_SPECIFIC);
      expect(text(errorMessage)).toBe(ERROR_MESSAGE_SPECIFIC);

      const fieldErrorList = de.query($SELECT_CALLBACK_DATA_FIELD_ERROR_LIST);
      expect(fieldErrorList).toBeTruthy();
      const firstFieldError = fieldErrorList.query($SELECT_FIRST_FIELD_ERROR);
      expect(text(firstFieldError)).toBe('First field error');
      const secondFieldError = fieldErrorList.query($SELECT_SECOND_FIELD_ERROR);
      expect(text(secondFieldError)).toBe('Second field error');

      // The page is not valid, so the editForm FormGroup should retain all autocomplete user FormControls because
      // their removal is not triggered
      const formControlKeys = Object.keys((comp.editForm.get('data') as FormGroup).controls);
      const formControlKeysWithJudicialUsers = Object.keys((FORM_GROUP.get('data') as FormGroup).controls);
      expect(formControlKeys.length).toBe(4);
      expect(formControlKeys.includes(formControlKeysWithJudicialUsers[0])).toBe(true);
      expect(formControlKeys.includes(formControlKeysWithJudicialUsers[1])).toBe(true);
      expect(formControlKeys.includes(formControlKeysWithJudicialUsers[2])).toBe(true);
      expect(formControlKeys.includes(formControlKeysWithJudicialUsers[3])).toBe(true);
    });

    it('should not display generic error heading and message when there are specific callback errors', () => {
      comp.caseEdit.error = {
        status: 422,
        callbackErrors: ['First error', 'Second error'],
        callbackWarnings: null,
        details: null,
      } as HttpError;

      fixture.detectChanges();

      const error = de.query($SELECT_ERROR_SUMMARY);
      expect(error).toBeFalsy();
    });

    it('should not display generic error heading and message when there are specific callback warnings', () => {
      comp.caseEdit.error = {
        status: 422,
        callbackErrors: null,
        callbackWarnings: ['First warning', 'Second warning'],
        details: null,
      } as HttpError;

      fixture.detectChanges();

      const error = de.query($SELECT_ERROR_SUMMARY);
      expect(error).toBeFalsy();
    });

    it('should change button label when callback warnings notified', () => {
      comp.ngOnInit();
      fixture.detectChanges();
      const callbackErrorsContext: CallbackErrorsContext =
        new CallbackErrorsContext();
      callbackErrorsContext.triggerText = CaseEditPageText.TRIGGER_TEXT_START;
      comp.callbackErrorsNotify(callbackErrorsContext);

      fixture.detectChanges();
      const button = de.query($SELECT_SUBMIT_BUTTON);
      expect(button.nativeElement.textContent).toEqual(
        CaseEditPageText.TRIGGER_TEXT_START
      );
      expect(comp.caseEdit.ignoreWarning).toBeFalsy();

      callbackErrorsContext.ignoreWarning = true;
      callbackErrorsContext.triggerText =
        CaseEditPageText.TRIGGER_TEXT_CONTINUE;
      comp.callbackErrorsNotify(callbackErrorsContext);

      fixture.detectChanges();
      expect(button.nativeElement.textContent).toEqual(
        CaseEditPageText.TRIGGER_TEXT_CONTINUE
      );
      expect(comp.caseEdit.ignoreWarning).toBeTruthy();
    });

    it('should filter caseFieldValue and remove unnecessary controls when not a linked cases event trigger', () => {
      linkedCasesService.isLinkedCasesEventTrigger = false;
      linkedCasesService.casesToUnlink = ['1'];
      linkedCasesService.caseFieldValue = [{ id: '1' }, { id: '2' }];
      comp.editForm = formBuilder.group({
        data: formBuilder.group({
          caseLinks: formBuilder.array([]),
          caseNameHmctsInternal: [null],
          maintainCaseLinksFlag: [null],
          caseLinksFlag: [null]
        })
      });
      comp.eventTrigger = {
        ['case_fields']: [
          {
            id: 'bothDefendants',
            label: 'Both Defendants',
            value: {
              people: {
                value: true
              }
            }
          }
        ]
      } as unknown as CaseEventTrigger;
      comp.submit();

      expect(comp.editForm.controls.data.get('caseNameHmctsInternal')).toBeNull();
      expect(comp.editForm.controls.data.get('maintainCaseLinksFlag')).toBeNull();
    });

    it('should remove unnecessary controls when a linked cases event trigger', () => {
      linkedCasesService.isLinkedCasesEventTrigger = true;
      linkedCasesService.linkedCases = [{
        caseReference: '1',
        reasons: [],
        createdDateTime: '',
        caseType: '',
        caseTypeDescription: '',
        caseState: '',
        caseStateDescription: '',
        caseService: '',
        caseName: ''
      }];
      comp.editForm = formBuilder.group({
        data: formBuilder.group({
          caseLinks: formBuilder.array([]),
          caseNameHmctsInternal: [null],
          maintainCaseLinksFlag: [null],
          caseLinksFlag: [null]
        })
      });
      comp.eventTrigger = {
        ['case_fields']: [
          {
            id: 'bothDefendants',
            label: 'Both Defendants',
            value: {
              people: {
                value: true
              }
            }
          }
        ]
      } as unknown as CaseEventTrigger;

      comp.submit();

      expect(comp.editForm.controls.data.get('caseNameHmctsInternal')).toBeNull();
      expect(comp.editForm.controls.data.get('caseLinksFlag')).toBeNull();
    });

    it('should call syncConditionalShowStates on each CaseEditFormComponent instance before form validation', () => {
      const syncSpy = jasmine.createSpy('syncConditionalShowStates');
      const mockFormComponent = { syncConditionalShowStates: syncSpy };
      const forEachSpy = jasmine.createSpy('forEach').and.callFake((fn: Function) => fn(mockFormComponent));
      (comp as any).caseEditFormComponents = { forEach: forEachSpy };

      comp.eventTrigger = {
        id: 'testEvent',
        case_fields: [caseField1],
        name: 'Test event trigger name',
        can_save_draft: false,
        event_token: 'test-token'
      } as unknown as CaseEventTrigger;

      comp.submit();

      expect(forEachSpy).toHaveBeenCalled();
      expect(syncSpy).toHaveBeenCalled();
    });

    it('should not throw when caseEditFormComponents is an empty QueryList during submit', () => {
      (comp as any).caseEditFormComponents = { forEach: jasmine.createSpy('forEach') };

      comp.eventTrigger = {
        id: 'testEvent',
        case_fields: [caseField1],
        name: 'Test event trigger name',
        can_save_draft: false,
        event_token: 'test-token'
      } as unknown as CaseEventTrigger;

      expect(() => comp.submit()).not.toThrow();
    });
  });

  describe('previous the form', () => {
    beforeEach(
      waitForAsync(() => {
        const loadingServiceMock = jasmine.createSpyObj('loadingService', ['register', 'unregister']);
        const addressesServiceMock = jasmine.createSpyObj('addressesService', ['setMandatoryError']);
        firstPage.id = 'first page';
        cancelled = createSpyObj('cancelled', ['emit']);
        const caseFields: CaseField[] = [
          createCaseField('field1', 'field1Value'),
        ];

        caseEditComponentStub = {
          form: FORM_GROUP,
          wizard: WIZARD,
          data: '',
          eventTrigger: {
            case_fields: caseFields,
            name: 'Test event trigger name',
            can_save_draft: true,
          },
          hasPrevious: () => true,
          getPage: () => firstPage,
          first: () => Promise.resolve(true),
          next: () => Promise.resolve(true),
          previous: () => Promise.resolve(true),
          cancel: () => undefined,
          cancelled,
          validate: (caseEventData: CaseEventData, pageId: string) => of(caseEventData),
          saveDraft: (caseEventData: CaseEventData) => draftObservable,
          caseDetails: {
            case_id: '1234567812345678',
            tabs: [],
            metadataFields: [caseField2],
          },
          getNextPage: () => null,
          callbackErrorsSubject: new Subject<any>(),
          validPageList: pageList
        };
        snapshot = {
          queryParamMap: createSpyObj('queryParamMap', ['get']),
        };
        route = {
          params: of({ id: 123 }),
          snapshot,
        };

        matDialogRef = createSpyObj<MatDialogRef<SaveOrDiscardDialogComponent>>(
          'MatDialogRef',
          ['afterClosed', 'close']
        );
        dialog = createSpyObj<MatDialog>('dialog', ['open']);
        dialog.open.and.returnValue(matDialogRef);

        spyOn(caseEditComponentStub, 'previous').and.returnValue(Promise.resolve(true));
        spyOn(formValueService, 'sanitise').and.returnValue(
          caseEventDataPrevious
        );
        spyOn(formValueService, 'sanitiseDynamicLists').and.returnValue(
          caseEventDataPrevious
        );

        caseEditDataService = {
          caseEventTriggerName$: of('ADD'),
          clearFormValidationErrors: createSpyObj('caseEditDataService', [
            'clearFormValidationErrors',
          ]),
          addFormValidationError: createSpyObj('caseEditDataService', [
            'addFormValidationError',
          ]),
          setCaseLinkError: createSpyObj('caseEditDataService', [
            'setCaseLinkError',
          ]),
          clearCaseLinkError: createSpyObj('caseEditDataService', [
            'clearCaseLinkError',
          ]),
          setCaseEventTriggerName: createSpyObj('caseEditDataService', [
            'setCaseEventTriggerName',
          ]),
          setCaseDetails: createSpyObj('caseEditDataService', [
            'setCaseDetails',
          ]),
          setCaseTitle: createSpyObj('caseEditDataService', [
            'setCaseTitle',
          ]),
          setCaseEditForm: createSpyObj('caseEditDataService', [
            'setCaseEditForm',
          ]),
          setTriggerSubmitEvent: createSpyObj('caseEditDataService', [
            'setTriggerSubmitEvent',
          ]),
          caseFormValidationErrors$: new BehaviorSubject<CaseEditValidationError[]>([]),
          caseEditForm$: of(caseEditComponentStub.form),
          caseIsLinkedCasesJourneyAtFinalStep$: of(false),
          caseTriggerSubmitEvent$: of(true)
        };

        const focusService = createSpyObj<FocusService>('FocusService', ['focus']);

        TestBed.configureTestingModule({
          declarations: [
            CaseEditPageComponent,
            CaseReferencePipe,
            CcdCaseTitlePipe,
            MockRpxTranslatePipe
          ],
          schemas: [CUSTOM_ELEMENTS_SCHEMA],
          providers: [
            { provide: FormValueService, useValue: formValueService },
            { provide: FormErrorService, useValue: formErrorService },
            { provide: CaseEditComponent, useValue: caseEditComponentStub },
            { provide: PageValidationService, useValue: pageValidationService },
            { provide: ActivatedRoute, useValue: route },
            { provide: MatDialog, useValue: dialog },
            { provide: CaseFieldService, useValue: caseFieldService },
            { provide: CaseEditDataService, useValue: caseEditDataService },
            { provide: FieldsUtils, useValue: fieldsUtils },
            PlaceholderService,
            { provide: LoadingService, useValue: loadingServiceMock },
            { provide: ValidPageListCaseFieldsService, useValue: validPageListCaseFieldsService },
            { provide: AddressesService, useValue: addressesServiceMock },
            { provide: LinkedCasesService, useValue: linkedCasesService },
            { provide: CaseFlagStateService, useValue: caseFlagStateService },
            { provide: FocusService, useValue: focusService }
          ],
        }).compileComponents();
      })
    );

    beforeEach(() => {
      fixture = TestBed.createComponent(CaseEditPageComponent);
      comp = fixture.componentInstance;

      wizardPage = createWizardPage([createCaseField('field1', 'field1Value')]);
      comp.currentPage = wizardPage;

      de = fixture.debugElement;
      spyOn(caseEditDataService, 'setCaseEventTriggerName').and.callFake(() => { });
      spyOn(caseEditDataService, 'setCaseDetails').and.callFake(() => { });
      spyOn(caseEditDataService, 'setCaseTitle').and.callFake(() => { });
      spyOn(caseEditDataService, 'setCaseEditForm').and.callFake(() => { });
      spyOn(caseEditDataService, 'setCaseLinkError').and.callThrough();
      spyOn(caseEditDataService, 'clearFormValidationErrors').and.callFake(() => { });
      spyOn(caseEditDataService, 'setTriggerSubmitEvent').and.callFake(() => { });
      spyOn(comp, 'buildCaseEventData').and.callThrough();
      fixture.detectChanges();
    });

    it('should call update after toPreviousPage', async () => {
      fixture.detectChanges();
      comp.toPreviousPage();
      fixture.whenStable().then(() => {
        expect(caseEventDataPrevious.case_reference).toEqual(
          caseEditComponentStub.caseDetails.case_id
        );
        // The call to buildCaseEventData() removes the additional JudicialUser FormControls before returning the
        // CaseEventData to be submitted
        expect(comp.buildCaseEventData).toHaveBeenCalled();
        expect(caseEventDataPrevious.ignore_warning).toEqual(
          comp.caseEdit.ignoreWarning
        );
        expect(caseEventDataPrevious.event_token).toEqual(
          comp.eventTrigger.event_token
        );
        expect(formValueService.sanitise).toHaveBeenCalled();
        expect(formValueService.sanitiseDynamicLists).toHaveBeenCalled();
      });
    });
  });

  describe('Check for Validation Error', () => {
    function createMockValidator(): ValidatorFn {
      return (control:AbstractControl) : ValidationErrors | null => {
        const value = control.value;

        if (!value) {
          return { mockRequired: true };
        }
      }
    }
    const F_GROUP = new FormGroup({
      data: new FormGroup({
        Invalidfield1: new FormControl(null, Validators.required),
        Invalidfield2: new FormControl(null, [
          Validators.required,
          Validators.minLength(5),
          Validators.maxLength(10),
        ]),
        OrganisationField: new FormControl(null, Validators.required),
        complexField1: new FormControl(null, Validators.required),
        complexField2: new FormControl(null, createMockValidator()),
        FlagLauncherField: new FormControl(null, {
          validators: (
            _: AbstractControl
          ): { [key: string]: boolean } | null => {
            // Dummy validator that always returns an error
            return { error: true };
          },
        }),
        judicialUserField_judicialUserControl: new FormControl(null, Validators.required)
      }),
    });

    const FIELD_TYPE_WITH_VALUES: FieldType = {
      id: 'Organisation',
      type: 'Complex',
      complex_fields: [
        {
          id: 'OrganisationName',
          label: 'Organisation Name',
          display_context: 'MANDATORY',
          field_type: {
            id: 'Text',
            type: 'Text',
          },
        } as CaseField,
      ],
    };

    const CASE_FIELD: CaseField = {
      id: 'OrganisationField',
      label: 'OrganisationField',
      display_context: 'MANDATORY',
      field_type: FIELD_TYPE_WITH_VALUES,
      value: '',
    } as CaseField;

    const ADDRESS_FIELD: CaseField = {
      id: 'AddressLine1',
      label: 'AddressLine1',
      display_context: 'MANDATORY',
      field_type: { id: 'Text', type: 'Text' },
      value: '',
    } as CaseField;

    beforeEach(
      waitForAsync(() => {
        const loadingServiceMock = jasmine.createSpyObj('loadingService', ['register', 'unregister']);
        const addressesServiceMock = jasmine.createSpyObj('addressesService', ['setMandatoryError']);
        firstPage.id = 'first page';
        cancelled = createSpyObj('cancelled', ['emit']);

        caseEditComponentStub = {
          form: F_GROUP,
          wizard: WIZARD,
          data: '',
          eventTrigger: {
            case_fields: [],
            name: 'Test event trigger name',
            can_save_draft: false,
          },
          hasPrevious: () => true,
          getPage: () => firstPage,
          first: () => Promise.resolve(true),
          next: () => Promise.resolve(true),
          previous: () => Promise.resolve(true),
          cancel: () => undefined,
          cancelled,
          validate: (caseEventData: CaseEventData) => of(caseEventData),
          saveDraft: (caseEventData: CaseEventData) => draftObservable,
          caseDetails: {
            case_id: '1234567812345678',
            tabs: [],
            metadataFields: [],
          },
          getNextPage: () => null,
          validPageList: pageList
        };
        snapshot = {
          queryParamMap: createSpyObj('queryParamMap', ['get']),
        };
        route = {
          params: of({ id: 123 }),
          snapshot,
        };
        matDialogRef = createSpyObj<MatDialogRef<SaveOrDiscardDialogComponent>>(
          'MatDialogRef',
          ['afterClosed', 'close']
        );
        dialog = createSpyObj<MatDialog>('dialog', ['open']);
        dialog.open.and.returnValue(matDialogRef);

        spyOn(caseEditComponentStub, 'first').and.returnValue(Promise.resolve(true));
        spyOn(caseEditComponentStub, 'next').and.returnValue(Promise.resolve(true));
        spyOn(caseEditComponentStub, 'previous').and.returnValue(Promise.resolve(true));

        caseEditDataService = {
          caseEventTriggerName$: of('ADD'),
          clearFormValidationErrors: createSpyObj('caseEditDataService', [
            'clearFormValidationErrors',
          ]),
          addFormValidationError: createSpyObj('caseEditDataService', [
            'addFormValidationError',
          ]),
          setCaseLinkError: createSpyObj('caseEditDataService', [
            'setCaseLinkError',
          ]),
          clearCaseLinkError: createSpyObj('caseEditDataService', [
            'clearCaseLinkError',
          ]),
          setCaseEventTriggerName: createSpyObj('caseEditDataService', [
            'setCaseEventTriggerName',
          ]),
          setCaseDetails: createSpyObj('caseEditDataService', [
            'setCaseDetails',
          ]),
          setCaseTitle: createSpyObj('caseEditDataService', [
            'setCaseTitle',
          ]),
          setCaseEditForm: createSpyObj('caseEditDataService', [
            'setCaseEditForm',
          ]),
          setTriggerSubmitEvent: createSpyObj('caseEditDataService', [
            'setTriggerSubmitEvent',
          ]),
          caseFormValidationErrors$: new BehaviorSubject<CaseEditValidationError[]>([]),
          caseEditForm$: of(caseEditComponentStub.form),
          caseIsLinkedCasesJourneyAtFinalStep$: of(false),
          caseTriggerSubmitEvent$: of(true)
        };

        const focusService = createSpyObj<FocusService>('FocusService', ['focus']);

        TestBed.configureTestingModule({
          declarations: [
            CaseEditPageComponent,
            CaseReferencePipe,
            CcdCaseTitlePipe,
            MockRpxTranslatePipe
          ],
          schemas: [CUSTOM_ELEMENTS_SCHEMA],
          providers: [
            { provide: FormValueService, useValue: formValueService },
            { provide: FormErrorService, useValue: formErrorService },
            { provide: CaseEditComponent, useValue: caseEditComponentStub },
            { provide: PageValidationService, useValue: pageValidationService },
            { provide: ActivatedRoute, useValue: route },
            { provide: MatDialog, useValue: dialog },
            { provide: CaseFieldService, useValue: caseFieldService },
            { provide: CaseEditDataService, useValue: caseEditDataService },
            { provide: FieldsUtils, useValue: fieldsUtils },
            PlaceholderService,
            { provide: LoadingService, useValue: loadingServiceMock },
            { provide: ValidPageListCaseFieldsService, useValue: validPageListCaseFieldsService },
            { provide: AddressesService, useValue: addressesServiceMock },
            { provide: LinkedCasesService, useValue: linkedCasesService },
            { provide: CaseFlagStateService, useValue: caseFlagStateService },
            { provide: FocusService, useValue: focusService }
          ],
        }).compileComponents();
      })
    );

    beforeEach(() => {
      fixture = TestBed.createComponent(CaseEditPageComponent);
      spyOn(caseEditDataService, 'setCaseEventTriggerName').and.callFake(() => { });
      spyOn(caseEditDataService, 'setCaseDetails').and.callFake(() => { });
      spyOn(caseEditDataService, 'setCaseTitle').and.callFake(() => { });
      spyOn(caseEditDataService, 'setCaseEditForm').and.callFake(() => { });
      spyOn(caseEditDataService, 'setCaseLinkError').and.callThrough();
      spyOn(caseEditDataService, 'addFormValidationError').and.callFake((validationError: CaseEditValidationError) => {
        caseEditDataService.caseFormValidationErrors$.next(
          caseEditDataService.caseFormValidationErrors$.getValue().concat([validationError])
        );
      });
      spyOn(caseEditDataService, 'clearFormValidationErrors').and.callFake(() => { });
      spyOn(caseEditDataService, 'setTriggerSubmitEvent').and.callFake(() => { });
      comp = fixture.componentInstance;
      readOnly.display_context = 'READONLY';
      wizardPage = createWizardPage(
        [createCaseField('field1', 'field1Value')],
        true
      );
      comp.currentPage = wizardPage;
    });

    it('should validate mandatory fields and log error message', () => {
      wizardPage.case_fields = [
        aCaseField('Invalidfield1', 'Invalidfield1', 'Text', 'MANDATORY', null),
        aCaseField('Invalidfield2', 'Invalidfield2', 'Text', 'MANDATORY', null),
        CASE_FIELD
      ];
      wizardPage.isMultiColumn = () => false;
      comp.editForm = F_GROUP;
      comp.currentPage = wizardPage;
      fixture.detectChanges();
      expect(comp.currentPageIsNotValid()).toBeTruthy();

      expect(comp.validationErrors.length).toBe(3);
      comp.generateErrorMessage(wizardPage.case_fields);
      comp.validationErrors.forEach((error) => {
        expect(error.message).toEqual('%FIELDLABEL% is required');
      });
    });

    it('should correctly indicate there is no issue with the field if there is no error', () => {
      const caseField = aCaseField(
        'Invalidfield2',
        'Invalidfield2',
        'Text',
        'MANDATORY',
        null
      );
      wizardPage.case_fields.push(caseField);
      wizardPage.isMultiColumn = () => false;
      F_GROUP.setValue({
        data: {
          Invalidfield2: 'testing',
          Invalidfield1: 'testing',
          OrganisationField: '',
          complexField1: '',
          complexField2: '',
          FlagLauncherField: null,
          judicialUserField_judicialUserControl: null
        },
      });
      comp.editForm = F_GROUP;
      comp.currentPage = wizardPage;
      fixture.detectChanges();
      expect(comp.currentPageIsNotValid()).toBeFalsy();

      comp.generateErrorMessage(wizardPage.case_fields);
      comp.validationErrors.forEach((error) => {
        expect(error.message).toEqual(
          'The field that is causing the error cannot be determined but there is an error present. Please fill in more of the form'
        );
      });
    });

    it('should correctly indicate there is no issue with the field if there is no related form control', () => {
      const caseField = aCaseField(
        'NewField1',
        'Field1',
        'Text',
        'MANDATORY',
        null
      );

      wizardPage.case_fields.push(caseField);
      comp.editForm = F_GROUP;

      comp.generateErrorMessage(wizardPage.case_fields);
      comp.validationErrors.forEach((error) => {
        expect(error.message).toEqual(
          'The field that is causing the error cannot be determined but there is an error present'
        );
      });
    });

    it('should validate minimum length field value and log error message', () => {
      const caseField = aCaseField(
        'Invalidfield2',
        'Invalidfield2',
        'Text',
        'MANDATORY',
        null
      );
      wizardPage.case_fields.push(caseField);
      wizardPage.isMultiColumn = () => false;
      F_GROUP.setValue({
        data: {
          Invalidfield2: 'test',
          Invalidfield1: 'test1',
          OrganisationField: '',
          complexField1: '',
          complexField2: '',
          FlagLauncherField: null,
          judicialUserField_judicialUserControl: null
        },
      });
      comp.editForm = F_GROUP;
      comp.currentPage = wizardPage;
      fixture.detectChanges();
      expect(comp.currentPageIsNotValid()).toBeTruthy();

      comp.generateErrorMessage(wizardPage.case_fields);
      comp.validationErrors.forEach((error) => {
        expect(error.message).toEqual(
          '%FIELDLABEL% is below the minimum length'
        );
      });
    });

    it('should validate maximum length field value and log error message', () => {
      const caseField = aCaseField(
        'Invalidfield2',
        'Invalidfield2',
        'Text',
        'MANDATORY',
        null
      );
      wizardPage.case_fields.push(caseField);
      wizardPage.isMultiColumn = () => false;
      F_GROUP.setValue({
        data: {
          Invalidfield2: 'testing1234',
          Invalidfield1: 'test1',
          OrganisationField: '',
          complexField1: '',
          complexField2: '',
          FlagLauncherField: null,
          judicialUserField_judicialUserControl: null
        },
      });
      comp.editForm = F_GROUP;
      comp.currentPage = wizardPage;
      fixture.detectChanges();
      expect(comp.currentPageIsNotValid()).toBeTruthy();

      comp.generateErrorMessage(wizardPage.case_fields);
      comp.validationErrors.forEach((error) => {
        expect(error.message).toEqual('%FIELDLABEL% exceeds the maximum length');
      });
    });

    it('should validate markdown pattern field value and log link markup error message', () => {
      const caseField = aCaseField(
        'InvalidMarkdownField',
        'Invalid Markdown Field',
        'Text',
        'MANDATORY',
        null
      );
      const control = new FormControl('bad [link](markup)');
      control.setErrors({ markDownPattern: true });
      comp.editForm = new FormGroup({
        data: new FormGroup({
          InvalidMarkdownField: control
        })
      });
      caseEditDataService.addFormValidationError.calls.reset();
      spyOn(window, 'scrollTo');

      comp.generateErrorMessage([caseField]);

      expect(caseEditDataService.addFormValidationError).toHaveBeenCalledWith({
        id: 'InvalidMarkdownField',
        message: 'The data entered is not valid for %FIELDLABEL%. Link mark up characters are not allowed in this field.',
        label: 'Invalid Markdown Field'
      });
    });

    it('should validate unsafe rich text and log an HTML content error message', () => {
      const caseField = aCaseField(
        'UnsafeRichTextField',
        'Case note',
        'RichTextArea',
        'MANDATORY',
        null
      );
      const control = new FormControl('&lt;script&gt;alert("xss")&lt;/script&gt;');
      control.setErrors({ unsafeRichText: true });
      comp.editForm = new FormGroup({
        data: new FormGroup({
          UnsafeRichTextField: control
        })
      });
      caseEditDataService.addFormValidationError.calls.reset();
      spyOn(window, 'scrollTo');

      comp.generateErrorMessage([caseField]);

      expect(caseEditDataService.addFormValidationError).toHaveBeenCalledWith({
        id: 'UnsafeRichTextField',
        message: 'The data entered is not valid for %FIELDLABEL%. Potentially unsafe HTML content is not allowed in this field.',
        label: 'Case note'
      });
    });

    it('should validate mandatory complex type fields and log error message', () => {
      const complexSubField1: CaseField = aCaseField(
        'childField1',
        'childField1',
        'Text',
        'MANDATORY',
        1,
        null,
        true,
        true
      );
      const complexSubField2: CaseField = aCaseField(
        'childField2',
        'childField2',
        'Text',
        'MANDATORY',
        2,
        null,
        false,
        true
      );
      wizardPage.case_fields.push(
        aCaseField(
          'complexField1',
          'complexField1',
          'Complex',
          'MANDATORY',
          1,
          [complexSubField1, complexSubField2],
          true,
          true
        )
      );

      wizardPage.isMultiColumn = () => false;
      comp.editForm = F_GROUP;
      comp.currentPage = wizardPage;
      fixture.detectChanges();
      expect(comp.currentPageIsNotValid()).toBeTruthy();

      expect(comp.validationErrors.length).toBe(1);
      comp.generateErrorMessage(wizardPage.case_fields);

      comp.validationErrors.forEach((error) => {
        expect(error.message).toEqual('%FIELDLABEL% is required');
      });
    });

    it('should interpolate placeholders in mandatory complex type validation labels', () => {
      const inlineDocTypeField: CaseField = aCaseField(
        'inlineDocType',
        'Document type',
        'Text',
        'OPTIONAL',
        1,
        null,
        true,
        true
      );
      const approvalField: CaseField = aCaseField(
        'isReady',
        'Is this ${judgeApproval1.inlineDocType} ready to be sealed and issued',
        'YesOrNo',
        'MANDATORY',
        2,
        null,
        true,
        true
      );
      const complexField: CaseField = aCaseField(
        'judgeApproval1',
        'Judge approval',
        'Complex',
        'MANDATORY',
        1,
        [inlineDocTypeField, approvalField],
        true,
        true
      );
      complexField.isComplex = () => true;
      complexField.isCollection = () => false;

      comp.editForm = new FormGroup({
        data: new FormGroup({
          judgeApproval1: new FormGroup({
            inlineDocType: new FormControl('order'),
            isReady: new FormControl(null, Validators.required)
          })
        })
      });
      comp.caseFields = [complexField];
      caseEditDataService.caseFormValidationErrors$.subscribe(
        validationErrors => comp.validationErrors = validationErrors
      );

      comp.generateErrorMessage([complexField]);

      expect(comp.validationErrors.length).toBe(1);
      expect(comp.validationErrors[0]).toEqual({
        id: 'isReady',
        message: '%FIELDLABEL% is required',
        label: 'Is this order ready to be sealed and issued'
      });
    });

    it('should interpolate placeholders in validation error translation args', () => {
      const inlineDocTypeField: CaseField = aCaseField(
        'inlineDocType',
        'Document type',
        'Text',
        'READONLY',
        1,
        null,
        true,
        true
      );
      inlineDocTypeField.value = 'order';
      const approvalField: CaseField = aCaseField(
        'isReady',
        'Is this ${judgeApproval1.inlineDocType} ready to be sealed and issued',
        'YesOrNo',
        'MANDATORY',
        2,
        null,
        true,
        true
      );
      const complexField: CaseField = aCaseField(
        'judgeApproval1',
        'Judge approval',
        'Complex',
        'MANDATORY',
        1,
        [inlineDocTypeField, approvalField],
        true,
        true
      );
      complexField.value = {
        inlineDocType: 'order',
        isReady: null
      };

      comp.editForm = new FormGroup({
        data: new FormGroup({
          judgeApproval1: new FormGroup({
            isReady: new FormControl(null, Validators.required)
          })
        })
      });
      comp.caseFields = [complexField];

      expect(comp.getRpxTranslatePipeArgs(approvalField.label)).toEqual({
        FIELDLABEL: 'Is this order ready to be sealed and issued'
      });
    });


    it('should prefix complex child field id when generateErrorMessage recurses', () => {
      const childField: CaseField = aCaseField(
        'AddressLine1',
        'Address Line 1',
        'Text',
        'MANDATORY',
        null
      );
      const parentField: CaseField = aCaseField(
        'propertyAddress',
        'Property Address',
        'Complex',
        'OPTIONAL',
        null,
        [childField],
        true,
        true
      );
      parentField.isComplex = () => true;

      const childControl = new FormControl(null, Validators.required);
      childControl['component'] = { idPrefix: 'propertyAddress__detail' };
      const addressGroup = new FormGroup({ AddressLine1: childControl });
      const editForm = new FormGroup({
        data: new FormGroup({ propertyAddress: addressGroup })
      });

      wizardPage.case_fields = [parentField];
      fixture.detectChanges();
      comp.editForm = editForm;
      comp.currentPage = wizardPage;

      comp.generateErrorMessage(wizardPage.case_fields);

      expect(comp.validationErrors.length).toBe(1);
      expect(comp.validationErrors[0].id).toBe('propertyAddress__detailAddressLine1');
    });

    it('should validate complex type fields and log error message when no error messages given', () => {
      const complexSubField1: CaseField = aCaseField(
        'childField1',
        'childField1',
        'Text',
        'OPTIONAL',
        1,
        null,
        true,
        true
      );
      const complexSubField2: CaseField = aCaseField(
        'childField2',
        'childField2',
        'Text',
        'OPTIONAL',
        2,
        null,
        false,
        true
      );
      const withoutSubFailureComplexField: CaseField = aCaseField(
        'complexField2',
        'complexField2',
        'Complex',
        'OPTIONAL',
        1,
        [complexSubField1, complexSubField2],
        true,
        true
      );
      withoutSubFailureComplexField.isComplex = () => true;
      wizardPage.isMultiColumn = () => false;
      wizardPage.case_fields.push(withoutSubFailureComplexField);
      comp.editForm = F_GROUP;
      comp.currentPage = wizardPage;
      fixture.detectChanges();
      expect(comp.currentPageIsNotValid()).toBeTruthy();
      expect(comp.validationErrors.length).toBe(1);
      comp.generateErrorMessage(wizardPage.case_fields);
      comp.validationErrors.forEach((error) => {
        expect(error.message).toEqual('There is an internal issue with complexField2 fields. The field that is causing the error cannot be determined but there is an error present');
      });
    });

    it('should validate FlagLauncher type field and log error message', () => {
      const flagLauncherField: CaseField = aCaseField(
        'FlagLauncherField',
        'flagLauncher',
        'FlagLauncher',
        'MANDATORY',
        1,
        null,
        false,
        true
      );
      // Add dummy functions for isComplex() and isCollection()
      flagLauncherField.isComplex = () => false;
      flagLauncherField.isCollection = () => false;
      // Set DisplayContextParameter to signal "create" mode
      flagLauncherField.display_context_parameter = '#ARGUMENT(CREATE)';
      wizardPage.case_fields.push(flagLauncherField);

      wizardPage.isMultiColumn = () => false;
      comp.editForm = F_GROUP;
      comp.currentPage = wizardPage;
      fixture.detectChanges();
      expect(comp.currentPageIsNotValid()).toBeTruthy();

      expect(comp.validationErrors.length).toBe(1);
      comp.generateErrorMessage(wizardPage.case_fields);
      comp.validationErrors.forEach((error) => {
        expect(error.message).toEqual(
          'Please select Next to complete the creation of the case flag'
        );
      });

      // Change DisplayContextParameter to signal "update" mode
      flagLauncherField.display_context_parameter = '#ARGUMENT(UPDATE)';
      comp.validationErrors = [];
      comp.generateErrorMessage(wizardPage.case_fields);
      expect(comp.validationErrors.length).toBe(1);
      comp.validationErrors.forEach((error) => {
        expect(error.message).toEqual(
          'Please select Next to complete the update of the selected case flag'
        );
      });
    });

    it('should validate JudicialUser field and set error message on component', () => {
      // Set up fake component reference on JudicialUser FormControl (required for setting "errors" property)
      F_GROUP.get('data.judicialUserField_judicialUserControl')['component'] = {};
      const judicialUserField = aCaseField(
        'judicialUserField',
        'judicialUser1',
        'JudicialUser',
        'MANDATORY',
        1,
        null,
        false,
        false
      );
      judicialUserField.field_type.type = 'Complex';
      wizardPage.case_fields.push(judicialUserField);
      wizardPage.isMultiColumn = () => false;
      comp.editForm = F_GROUP;
      comp.currentPage = wizardPage;
      fixture.detectChanges();
      expect(comp.currentPageIsNotValid()).toBeTruthy();
      expect(comp.validationErrors.length).toBe(1);
      comp.generateErrorMessage(wizardPage.case_fields);
    });

    it('should validate StaffUser field and set error message on component', () => {
      (F_GROUP.get('data') as FormGroup).addControl(
        'staffUserField_staffUserControl', new FormControl(null, Validators.required));
      F_GROUP.get('data.staffUserField_staffUserControl')['component'] = {};
      const staffUserField = aCaseField(
        'staffUserField',
        'staffUser1',
        'StaffUser',
        'MANDATORY',
        1,
        null,
        false,
        false
      );
      staffUserField.field_type.type = 'Complex';
      wizardPage.case_fields.push(staffUserField);
      wizardPage.isMultiColumn = () => false;
      comp.editForm = F_GROUP;
      comp.currentPage = wizardPage;
      fixture.detectChanges();

      expect(comp.currentPageIsNotValid()).toBeTruthy();
      comp.generateErrorMessage(wizardPage.case_fields);
      expect(F_GROUP.get('data.staffUserField_staffUserControl')['component'].errors).toEqual({ required: true });
    });
  });

  function createCaseField(
    id: string,
    value: any,
    displayContext = 'READONLY'
  ): CaseField {
    const cf = new CaseField();
    cf.id = id;
    cf.value = value;
    cf.display_context = displayContext;
    cf.field_type = {
      id: 'Text',
      type: 'Text'
    } as FieldType;
    return cf;
  }

  function createWizardPage(
    fields: CaseField[] = [],
    isMultiColumn = false,
    order = 0,
    id = 1
  ): WizardPage {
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
