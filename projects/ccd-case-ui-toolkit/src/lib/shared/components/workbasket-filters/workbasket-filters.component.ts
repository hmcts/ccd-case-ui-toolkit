import { AfterViewInit, Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { ActivatedRoute, ActivatedRouteSnapshot } from '@angular/router';
import { finalize, take } from 'rxjs/operators';
import { CaseField } from '../../domain/definition/case-field.model';
import { CaseEditValidationError } from '../../commons/case-edit-data/case-edit-validation.model';
import { CaseState } from '../../domain/definition/case-state.model';
import { CaseTypeLite } from '../../domain/definition/case-type-lite.model';
import { Jurisdiction } from '../../domain/definition/jurisdiction.model';
import { WorkbasketInputModel } from '../../domain/workbasket/workbasket-input.model';
import { AlertService } from '../../services/alert/alert.service';
import { FieldsUtils } from '../../services/fields/fields.utils';
import { JurisdictionService } from '../../services/jurisdiction/jurisdiction.service';
import { StructuredLoggerService } from '../../services/logging';
import { OrderService } from '../../services/order/order.service';
import { WindowService } from '../../services/window/window.service';
import { WorkbasketInputFilterService } from '../../services/workbasket/workbasket-input-filter.service';
import { safeJsonParse } from '../../json-utils';
import { DatePickerRangeComponent } from '../palette/datetime-picker-range/date-picker-range.component';

const FORM_GROUP_VAL_LOC_STORAGE = 'workbasket-filter-form-group-value';
const SAVED_QUERY_PARAM_LOC_STORAGE = 'savedQueryParams';
const REGION_LIST_AND_FRC_FILTER = 'regionList';

@Component({
  selector: 'ccd-workbasket-filters',
  templateUrl: './workbasket-filters.component.html',
  styleUrls: ['./workbasket-filters.component.scss'],
  standalone: false
})
export class WorkbasketFiltersComponent implements OnInit, AfterViewInit {
  public static readonly PARAM_JURISDICTION = 'jurisdiction';
  public static readonly PARAM_CASE_TYPE = 'case-type';
  public static readonly PARAM_CASE_STATE = 'case-state';
  private readonly logger = new StructuredLoggerService();

  private storedDateRange: any;
  private workbasketInputRequestId = 0;
  // Captures state before initFilters' asynchronous definition request completes.
  private initialApplyContext?: { preserveAlerts: boolean };

  public caseFields: CaseField[];

  @ViewChild(DatePickerRangeComponent) public datePickerRange?: DatePickerRangeComponent;

  @Input()
  public jurisdictions: Jurisdiction[];

  @Input()
  public defaults;

  @Output()
  public onApply: EventEmitter<any> = new EventEmitter();

  @Output()
  public onReset: EventEmitter<any> = new EventEmitter();

  @Output()
  public validationErrors: EventEmitter<CaseEditValidationError[]> = new EventEmitter<CaseEditValidationError[]>();

  public workbasketInputs: WorkbasketInputModel[];
  public workbasketInputsReady: boolean;

  public workbasketDefaults: boolean;

  public selected: {
    init?: boolean,
    jurisdiction?: Jurisdiction,
    caseType?: CaseTypeLite,
    caseState?: CaseState[],
    formGroup?: FormGroup,
    page?: number,
    metadataFields?: string[],
    textInputFields?: string[]
    // EXUI-3162 - selected is never undefined
  } = {};

  public formGroup: FormGroup = new FormGroup({});

  public selectedJurisdictionCaseTypes?: CaseTypeLite[];
  public selectedCaseTypeStates?: CaseState[];

  public initialised = false;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly workbasketInputFilterService: WorkbasketInputFilterService,
    private readonly orderService: OrderService,
    private readonly jurisdictionService: JurisdictionService,
    private readonly alertService: AlertService,
    private readonly windowService: WindowService) {
  }

  public scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private getDefaultJurisdiction(): Jurisdiction {
    if (!this.jurisdictions || this.jurisdictions.length === 0) {
      return null;
    }
    return this.defaults.jurisdiction_id
      ? this.jurisdictions.find(j => this.defaults.jurisdiction_id === j.id)
      : this.jurisdictions[0];
  }
  private getDefaultCaseType(): CaseTypeLite {
    return this.defaults.case_type_id
      ? this.getDefaultJurisdiction()?.caseTypes.find(ct => this.defaults.case_type_id === ct.id)
      : this.getDefaultJurisdiction()?.caseTypes[0];
  }

  public ngOnInit(): void {
    this.selected = {
      jurisdiction: null,
      caseType: null,
      formGroup: null,
      caseState: [],
      page: 1,
      metadataFields: []
    };
    // EXUI-3162 - do not use defaults unless present
    if (this.defaults) {
      const j = this.getDefaultJurisdiction();
      const ct = this.getDefaultCaseType();
      j.currentCaseType = ct;
      this.selected.jurisdiction = j ? j : null;
      this.selected.caseType = ct ? ct : null;
    }
    this.jurisdictionService.announceSelectedJurisdiction(this.selected.jurisdiction);
    this.route.queryParams.subscribe(params => {
      if (!this.initialised || !params || !Object.keys(params).length) {
        this.initFilters(false);
        this.initialised = true;
      }
    });
  }

  // Need this to set the date range in the form group after the view has initialized
  // Otherwise does not appear
  public ngAfterViewInit(): void {
    if (this.storedDateRange) {
      this.formGroup.patchValue({
        dateFrom: this.storedDateRange[0],
        dateTo: this.storedDateRange[1]
      });
    }
  }

  public apply(init: boolean): void {
    const initialApplyContext = this.initialApplyContext;
    this.initialApplyContext = undefined;

    // Save filters as query parameters for current route
    const queryParams = {};
    if (this.selected.jurisdiction) {
      queryParams[WorkbasketFiltersComponent.PARAM_JURISDICTION] = this.selected.jurisdiction.id;
    }
    if (this.selected.caseType) {
      queryParams[WorkbasketFiltersComponent.PARAM_CASE_TYPE] = this.selected.caseType.id;
    }
    if (this.selected.caseState && this.selected.caseState.length > 0) {
      queryParams[WorkbasketFiltersComponent.PARAM_CASE_STATE] = this.selected.caseState.map(state => state.id).join(',');
    }
    this.updateAlertPreservation(initialApplyContext?.preserveAlerts ?? !this.initialised);
    if (initialApplyContext) {
      this.restoreFormGroupForInitialApply();
    } else {
      this.updateFormGroupForApply();
    }
    this.selected.init = init;
    this.selected.page = 1;
    this.selected.metadataFields = this.getMetadataFields();
    this.updateSelectedTextInputFields();
    if (init && !this.datePickerRange?.dateRangeErrors?.length) {
      this.windowService.setLocalStorage(SAVED_QUERY_PARAM_LOC_STORAGE, JSON.stringify(queryParams));
      if (Object.keys(this.formGroup.controls).length > 0) {
        // Find all "special case" JudicialUser FormControl keys and remove the corresponding values from the
        // FormGroup value because these values are not intended to be stored and subsequently passed as query string
        // parameters when calling searchCases API endpoint
        const judicialUserControlValuesToRemove =
          Object.keys(this.formGroup.controls).filter((key) => key.endsWith('_judicialUserControl'));
        judicialUserControlValuesToRemove.forEach((controlKey) => delete this.formGroup.value[controlKey]);
        this.windowService.setLocalStorage(FORM_GROUP_VAL_LOC_STORAGE, JSON.stringify(this.formGroup.value));
      }
    }
    // Announce selected jurisdiction via JurisdictionService
    if (this.selected.jurisdiction) {
      // Set the selected case type as the current case type of the selected jurisdiction
      this.selected.jurisdiction.currentCaseType = this.selected.caseType;
      this.jurisdictionService.announceSelectedJurisdiction(this.selected.jurisdiction);
    }
    // Apply filters
    this.onApply.emit({ selected: this.selected, queryParams });
    this.setFocusToTop();
  }

  private updateAlertPreservation(preserveAlerts: boolean): void {
    // without explicitly preserving alerts any message on the page
    // would be cleared out because of this initial navigation.
    // The above is only true if no alerts were set prior to loading case list page.
    if (!this.alertService.isPreserveAlerts()) {
      this.alertService.setPreserveAlerts(preserveAlerts);
    }
  }

  private restoreFormGroupForInitialApply(): void {
    const storedFormGroup = safeJsonParse<any>(
      this.windowService.getLocalStorage(FORM_GROUP_VAL_LOC_STORAGE),
      null
    );
    this.storedDateRange = [storedFormGroup?.dateFrom, storedFormGroup?.dateTo];
    this.selected.formGroup = storedFormGroup && Object.keys(storedFormGroup).length > 0 ? storedFormGroup : null;
    this.formGroup.patchValue(storedFormGroup || {});
  }

  private updateFormGroupForApply(): void {
    if (Object.keys(this.formGroup.controls).length === 0) {
      const storedFormGroup = safeJsonParse<any>(
        this.windowService.getLocalStorage(FORM_GROUP_VAL_LOC_STORAGE),
        null
      );
      this.storedDateRange = [storedFormGroup?.dateFrom, storedFormGroup?.dateTo];
      this.selected.formGroup = storedFormGroup && Object.keys(storedFormGroup).length > 0 ? storedFormGroup : null;
    } else {
      // Update form group filters
      this.updateFormGroupFilters();
      this.datePickerRange?.normaliseDateRange();

      this.selected.formGroup = this.formGroup;
    }
  }

  private updateSelectedTextInputFields(): void {
    if (this.workbasketInputsReady) {
      this.selected.textInputFields = this.getTextInputFields();
    } else {
      delete this.selected.textInputFields;
    }
  }

  public reset(): void {
    this.windowService.removeLocalStorage(FORM_GROUP_VAL_LOC_STORAGE);
    this.windowService.removeLocalStorage(SAVED_QUERY_PARAM_LOC_STORAGE);
    this.datePickerRange?.reset();
    setTimeout(() => {
      this.resetFieldsWhenNoDefaults();
      this.onReset.emit(true);
    }, 500);
  }

  // Date range validation errors handler
  // Currently the only validation errors present
  public onDateRangeValidationErrors(errors: CaseEditValidationError[]): void {
    this.validationErrors.emit(errors);
  }

  public getMetadataFields(): string[] {
    if (this.workbasketInputs) {
      return this.workbasketInputs
        .filter(workbasketInput => workbasketInput.field.metadata === true)
        .map(workbasketInput => workbasketInput.field.id);
    }
  }

  public onJurisdictionIdChange() {
    this.clearStoredWorkbasketFilterValues();
    if (this.selected.jurisdiction) {
      this.jurisdictionService.announceSelectedJurisdiction(this.selected.jurisdiction);
      this.selectedJurisdictionCaseTypes = this.selected.jurisdiction.caseTypes.length > 0
        ? this.selected.jurisdiction.caseTypes : null;
      // Line was too long for linting so refactored it.
      if (this.workbasketDefaults && this.selectedJurisdictionCaseTypes) {
        this.selected.caseType = this.selectedJurisdictionCaseTypes[0];
      } else {
        this.selected.caseType = null;
      }

      this.selected.caseState = [];
      this.clearWorkbasketInputs();

      if (!this.isApplyButtonDisabled()) {
        this.onCaseTypeIdChange(false);
      }
    } else {
      this.clearWorkbasketInputs();
      this.resetCaseType();
      this.resetCaseState();
    }
  }

  public onCaseTypeIdChange(clearStoredValues = true, onInputsLoaded?: () => void): void {
    if (clearStoredValues) {
      this.clearStoredWorkbasketFilterValues();
    }
    if (this.selected.caseType) {
      this.selectedCaseTypeStates = this.sortStates(this.selected.caseType.states);
      this.selected.caseState = [];
      this.clearDynamicFormControls();
      this.clearWorkbasketInputs();
      const requestId = this.workbasketInputRequestId;
      if (!this.isApplyButtonDisabled()) {
        this.workbasketInputFilterService.getWorkbasketInputs(this.selected.jurisdiction.id, this.selected.caseType.id).pipe(
          take(1),
          finalize(() => {
            if (requestId === this.workbasketInputRequestId) {
              onInputsLoaded?.();
            }
          })
        ).subscribe(workbasketInputs => {
          if (requestId !== this.workbasketInputRequestId) {
            return;
          }
          this.workbasketInputsReady = true;
          this.workbasketInputs = workbasketInputs
            .sort(this.orderService.sortAsc);
          const formValue = this.windowService.getLocalStorage(FORM_GROUP_VAL_LOC_STORAGE);

          workbasketInputs.forEach(item => {
            if (item.field.elementPath) {
              item.field.id = `${item.field.id}.${item.field.elementPath}`;
            }
            item.field.label = item.label;
            if (formValue) {
              const searchFormValueObject = JSON.parse(formValue);
              item.field.value = searchFormValueObject[item.field.id];
            }
          });
          this.getCaseFields();
        }, error => this.logger.error('Workbasket input fields request will be discarded.', { error }));
      }
    } else {
      this.clearWorkbasketInputs();
      this.resetCaseState();
    }
  }

  public isCaseTypesDropdownDisabled(): boolean {
    return !this.selectedJurisdictionCaseTypes;
  }

  public isCaseStatesDropdownDisabled(): boolean {
    return !this.selected.caseType || !(this.selected.caseType.states && this.selected.caseType.states.length > 0);
  }

  public isApplyButtonDisabled(): boolean {
    return !(this.selected.jurisdiction && this.selected.caseType);
  }

  public isSearchableAndWorkbasketInputsReady(): boolean {
    return this.selected.jurisdiction && this.selected.caseType && this.workbasketInputsReady;
  }

  /**
   * This method is used to clear the previously used
   * form group control filter values to make sure only the
   * currently selected form group control filter values are present.
   *
   * Has been implemented for 'Region and FRC filters' and can be extended
   * in future to incorporate other dynamic filters.
   */
  public updateFormGroupFilters(): void {
    // Read the form group from local storage
    const formGroupLS = safeJsonParse(this.windowService.getLocalStorage(FORM_GROUP_VAL_LOC_STORAGE), null);

    // Form group local storage is available and contains regionList property
    if (!!formGroupLS && formGroupLS.hasOwnProperty(REGION_LIST_AND_FRC_FILTER)) {
      if (this.formGroup.get(REGION_LIST_AND_FRC_FILTER)) {
        // If regionList value does not match between local storage and form group
        // then the filter value has been changed and we need to clear the old filter values
        if (formGroupLS[REGION_LIST_AND_FRC_FILTER] !== this.formGroup.get(REGION_LIST_AND_FRC_FILTER).value) {
          for (const key in formGroupLS) {
            if (formGroupLS.hasOwnProperty(key)) {
              const value = formGroupLS[key];
              // Clear the filter form group control values if it has a value in local storage
              // The regionList form group control value should be ignored as it always contain the latest value
              if (key !== REGION_LIST_AND_FRC_FILTER && value !== null) {
                this.formGroup.get(key).setValue(null);
              }
            }
          }
        }
      }
    }
  }

  private sortStates(states: CaseState[]) {
    return states.sort(this.orderService.sortAsc);
  }

  /**
   * Try to initialise filters based on query parameters or workbasket defaults.
   * Query parameters, when available, take precedence over workbasket defaults.
   */
  private initFilters(init: boolean, resetCaseState = false) {
    const preserveAlerts = !this.initialised;
    const routeSnapshot: ActivatedRouteSnapshot = this.route.snapshot;
    this.applySavedQueryParams(routeSnapshot);
    const selectedJurisdictionId = this.getSelectedJurisdictionId(routeSnapshot);
    if (selectedJurisdictionId) {
      this.selected.jurisdiction = this.jurisdictions.find(j => selectedJurisdictionId === j.id);
      if (this.selected.jurisdiction?.caseTypes.length) {
        this.selectedJurisdictionCaseTypes = this.selected.jurisdiction.caseTypes;
        this.selected.caseType = this.selectCaseType(this.selected, this.selectedJurisdictionCaseTypes, routeSnapshot);
        if (this.selected.caseType) {
          let applyWhenDefinitionsLoad = false;
          let selectedStateReady = false;
          this.onCaseTypeIdChange(false, () => {
            this.applyInitialFiltersWhenReady(init, preserveAlerts, selectedStateReady, () => {
              applyWhenDefinitionsLoad = true;
            });
          });
          this.selected.caseState = resetCaseState
            ? []
            : this.selectCaseStates(this.selected.caseType, routeSnapshot);
          selectedStateReady = true;
          if (applyWhenDefinitionsLoad) {
            this.applyInitialFilters(init, preserveAlerts);
          }
          this.workbasketDefaults = true;
          return;
        }
        this.workbasketDefaults = true;
      }
    } else {
      this.selected.jurisdiction = null;
      this.selected.caseType = null;
    }
    this.applyInitialFilters(init, preserveAlerts);
  }

  private applySavedQueryParams(routeSnapshot: ActivatedRouteSnapshot): void {
    const savedQueryParams = this.windowService.getLocalStorage(SAVED_QUERY_PARAM_LOC_STORAGE);
    if (savedQueryParams) {
      routeSnapshot.queryParams = JSON.parse(savedQueryParams);
    }
  }

  private getSelectedJurisdictionId(routeSnapshot: ActivatedRouteSnapshot) {
    return routeSnapshot.queryParams[WorkbasketFiltersComponent.PARAM_JURISDICTION] || this.defaults?.jurisdiction_id;
  }

  private applyInitialFilters(init: boolean, preserveAlerts: boolean): void {
    this.initialApplyContext = { preserveAlerts };
    this.apply(init);
  }

  private applyInitialFiltersWhenReady(
    init: boolean,
    preserveAlerts: boolean,
    selectedStateReady: boolean,
    deferInitialApply: () => void
  ): void {
    if (selectedStateReady) {
      this.applyInitialFilters(init, preserveAlerts);
    } else {
      deferInitialApply();
    }
  }

  private selectCaseStates(caseType: CaseTypeLite, routeSnapshot: ActivatedRouteSnapshot): CaseState[] {
    let caseStates: CaseState[] = [];
    if (caseType) {
      const selectedCaseStateIds = this.selectCaseStateIdsFromQueryOrDefaults(
        routeSnapshot,
        this.defaults?.state_id
      );
      caseStates = (this.selectedCaseTypeStates || caseType.states || [])
        .filter(state => selectedCaseStateIds.includes(state.id));
    }
    return caseStates;
  }

  private selectCaseStateIdsFromQueryOrDefaults(routeSnapshot: ActivatedRouteSnapshot, defaultCaseStateId: string): string[] {
    const queryState = routeSnapshot.queryParams[WorkbasketFiltersComponent.PARAM_CASE_STATE];
    const stateValue = queryState || defaultCaseStateId;
    if (!stateValue) {
      return [];
    }
    return (Array.isArray(stateValue) ? stateValue : String(stateValue).split(','))
      .map(stateId => String(stateId).trim())
      .filter(Boolean);
  }

  private selectCaseType(selected: any, caseTypes: CaseTypeLite[], routeSnapshot: ActivatedRouteSnapshot): CaseTypeLite {
    let caseType;
    if (selected.jurisdiction) {
      const selectedCaseTypeId = this.selectCaseTypeIdFromQueryOrDefaults(routeSnapshot, (this.defaults && this.defaults.case_type_id));
      caseType = caseTypes.find(ct => selectedCaseTypeId === ct.id);
    }
    return caseType ? caseType : caseTypes[0];
  }

  private selectCaseTypeIdFromQueryOrDefaults(routeSnapshot: ActivatedRouteSnapshot, defaultCaseTypeId: string): string {
    return routeSnapshot.queryParams[WorkbasketFiltersComponent.PARAM_CASE_TYPE] || defaultCaseTypeId;
  }

  private resetFieldsWhenNoDefaults() {
    this.resetCaseState();
    this.resetCaseType();
    this.clearWorkbasketInputs();
    this.workbasketDefaults = false;
    this.selected.jurisdiction = null;
    this.initialised = false;
    this.initFilters(true, true);
  }

  private clearWorkbasketInputs() {
    this.workbasketInputRequestId++;
    this.workbasketInputsReady = false;
    this.workbasketInputs = [];
    if (this.selected) {
      delete this.selected.textInputFields;
    }
  }

  private getTextInputFields(): string[] {
    return (this.workbasketInputs || [])
      .filter((workbasketInput) => workbasketInput.field?.field_type?.type === 'Text')
      .map((workbasketInput) => workbasketInput.field.id);
  }

  private clearStoredWorkbasketFilterValues() {
    this.windowService.removeLocalStorage(FORM_GROUP_VAL_LOC_STORAGE);
  }

  private resetCaseState() {
    this.defaults.state_id = null;
    this.selected.caseState = [];
    this.selectedCaseTypeStates = null;
  }

  private resetCaseType() {
    this.selected.caseType = undefined; // option should be blank rather than "Select a value" in case of reset.
    this.selectedJurisdictionCaseTypes = null;
  }

  private setFocusToTop() {
    window.scrollTo(0, 0);

    const topContainer = document.getElementById('search-result-heading__text');
    if (topContainer) {
      topContainer.focus();
    }
  }

  private getCaseFields(): void {
    if (this.workbasketInputs) {
      this.caseFields = this.workbasketInputs.map(item => FieldsUtils.convertToCaseField(item.field));
    }
  }

  // clear the dynamic date range filter
  private clearDynamicFormControls(): void {
    Object.keys(this.formGroup.controls)
      .filter((controlName) => !DatePickerRangeComponent.isRangeControl(controlName))
      .forEach((controlName) => this.formGroup.removeControl(controlName));
  }
}
