import { Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { AbstractAppConfig } from '../../../app.config';
import { CaseTab, CaseView } from '../../domain';
import { CaseNotifier } from '../case-editor';
import { OrderService } from '../../services';

@Component({
  selector: 'ccd-case-viewer',
  templateUrl: './case-viewer.component.html',
  standalone: false
})
export class CaseViewerComponent implements OnInit, OnChanges, OnDestroy {
  public static readonly METADATA_FIELD_ACCESS_PROCESS_ID = '[ACCESS_PROCESS]';
  public static readonly METADATA_FIELD_ACCESS_GRANTED_ID = '[ACCESS_GRANTED]';
  public static readonly NON_STANDARD_USER_ACCESS_TYPES = ['CHALLENGED', 'SPECIFIC'];
  public static readonly BASIC_USER_ACCESS_TYPES = 'BASIC';

  @Input() public hasPrint = true;
  @Input() public hasEventSelector = true;
  @Input() public caseDetails: CaseView;
  @Input() public prependedTabs: CaseTab[] = [];
  @Input() public appendedTabs: CaseTab[] = [];

  public caseSubscription: Subscription;
  public userAccessType: string;
  public accessGranted: boolean;
  private initialized = false;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly caseNotifier: CaseNotifier,
    private readonly appConfig: AbstractAppConfig,
    private readonly orderService: OrderService
  ) {}

  public ngOnInit(): void {
    this.loadCaseDetails();
    this.initialized = true;
  }

  public ngOnChanges(changes: SimpleChanges): void {
    // ngOnInit handles the initial case. Later, only a case change needs to reprocess it.
    if (this.initialized && changes.caseDetails) {
      this.loadCaseDetails();
    }
  }

  public ngOnDestroy(): void {
    this.caseSubscription?.unsubscribe();
  }

  public loadCaseDetails(): void {
    // The notifier is a fallback. Stop it before switching cases so it cannot replace an explicit case.
    this.caseSubscription?.unsubscribe();
    this.caseSubscription = undefined;

    this.caseDetails = this.caseDetails || this.route.snapshot.data.case;
    this.setUserAccessType(this.caseDetails);
    if (this.caseDetails) {
      this.caseDetails.tabs = this.orderService.sort(this.caseDetails.tabs);
      this.caseDetails.tabs = this.suffixDuplicateTabs(this.caseDetails.tabs);
    } else {
      this.caseSubscription = this.caseNotifier.caseView.subscribe((caseDetails) => {
        this.caseDetails = caseDetails;
        this.setUserAccessType(this.caseDetails);
      });
    }
  }

  public setUserAccessType(caseDetails: CaseView): void {
    // Cases without access metadata use the defaults for this case, even after a restricted case.
    const metadataFields = Array.isArray(caseDetails?.metadataFields) ? caseDetails.metadataFields : [];
    const accessProcess = metadataFields.find((metadataField) =>
      metadataField.id === CaseViewerComponent.METADATA_FIELD_ACCESS_PROCESS_ID);
    const accessGranted = metadataFields.find((metadataField) =>
      metadataField.id === CaseViewerComponent.METADATA_FIELD_ACCESS_GRANTED_ID);
    this.accessGranted = accessGranted ? accessGranted.value !== CaseViewerComponent.BASIC_USER_ACCESS_TYPES : false;
    this.userAccessType = accessProcess ? accessProcess.value : null;
  }

  public isDataLoaded(): boolean {
    return !!this.caseDetails;
  }

  public hasStandardAccess(): boolean {
    return !this.accessGranted ? !CaseViewerComponent.NON_STANDARD_USER_ACCESS_TYPES.includes(this.userAccessType) : true;
  }

  private suffixDuplicateTabs(tabs: CaseTab[]): CaseTab[] {
    const count = {};
    const firstOccurences = {};

    let item: string;
    let itemCount: number;
    for (let i = 0, c = tabs.length; i < c; i++) {
      item = tabs[i].label;
      itemCount = count[item];
      itemCount = count[item] = (itemCount == null ? 1 : itemCount + 1);

      if (count[item] > 1) {
        tabs[i].label = tabs[i].label + Array(count[item] - 1).fill('_').join('');
      } else {
        firstOccurences[item] = i;
      }
    }

    return tabs;
  }
}
