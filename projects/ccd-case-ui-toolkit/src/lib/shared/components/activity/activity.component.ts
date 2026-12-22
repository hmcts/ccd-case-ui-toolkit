import { Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges } from '@angular/core';
import { Subject, Subscription } from 'rxjs';
import { Activity, ActivityInfo, DisplayMode } from '../../domain/activity/activity.model';
import { ActivityPollingService } from '../../services/activity/activity.polling.service';

@Component({
  selector: 'ccd-activity',
  templateUrl: './activity.component.html',
  styleUrls: ['./activity.component.css'],
  standalone: false
})
export class ActivityComponent implements OnInit, OnChanges, OnDestroy {
  public activity: Activity;
  public dspMode = DisplayMode;

  public viewersText: string;
  public editorsText: string;

  public subscription: Subject<Activity>;
  private authorizationSubscription: Subscription;

  @Input()
  public caseId: string;

  @Input()
  public displayMode: DisplayMode;
  private readonly VIEWERS_PREFIX = '';
  private readonly VIEWERS_SUFFIX = 'viewing this case';
  private readonly EDITORS_PREFIX = 'This case is being updated by ';
  private readonly EDITORS_SUFFIX = '';

  constructor(private readonly activityPollingService: ActivityPollingService) {}

  public ngOnInit() {
    this.authorizationSubscription = this.activityPollingService.enabled$.subscribe(enabled => {
      if (!enabled) {
        // Discard activity received under the previous credentials.
        this.resetActivity();
      }
    });
    this.subscribeToCase();
  }

  public ngOnChanges(changes: SimpleChanges): void {
    if (changes.caseId && !changes.caseId.firstChange) {
      this.subscribeToCase();
    }
  }

  private subscribeToCase(): void {
    this.subscription?.complete();
    this.resetActivity();
    this.subscription = this.caseId
      ? this.activityPollingService.subscribeToActivity(this.caseId, activity => this.onActivityChange(activity))
      : undefined;
  }

  private resetActivity(): void {
    this.activity = new Activity();
    this.activity.caseId = this.caseId;
    this.activity.editors = [];
    this.activity.unknownEditors = 0;
    this.activity.viewers = [];
    this.activity.unknownViewers = 0;
    this.viewersText = '';
    this.editorsText = '';
  }

  public onActivityChange(newActivity: Activity) {
    this.activity = newActivity;
    this.viewersText = this.generateDescription(this.VIEWERS_PREFIX,
      this.VIEWERS_SUFFIX,
      this.activity.viewers,
      this.activity.unknownViewers);
    this.editorsText = this.generateDescription(this.EDITORS_PREFIX,
      this.EDITORS_SUFFIX,
      this.activity.editors,
      this.activity.unknownEditors);
  }

  public isActivityEnabled() {
    return this.activityPollingService.isEnabled;
  }

  public isActiveCase() {
    return this.activity.editors.length || this.activity.viewers.length || this.activity.unknownEditors || this.activity.unknownViewers;
  }

  public viewersPresent(): boolean {
    return (this.activity.viewers.length > 0 || this.activity.unknownViewers > 0);
  }

  public editorsPresent(): boolean {
    return (this.activity.editors.length > 0 || this.activity.unknownEditors > 0);
  }

  public ngOnDestroy(): void {
    this.subscription?.complete();
    this.authorizationSubscription?.unsubscribe();
  }

  public generateDescription(prefix: string, suffix: string, namesArray: ActivityInfo[], unknownCount) {
    let resultText = prefix;
    resultText += namesArray.map(activityInfo => `${activityInfo.forename} ${activityInfo.surname}`).join(', ');
    if (unknownCount > 0) {
      resultText += (namesArray.length > 0 ? ` and ${unknownCount} other` : `${unknownCount} user`);
      resultText += ( unknownCount > 1 ? 's' : '');
    } else {
      resultText = this.replaceLastCommaWithAnd(resultText);
    }
    if (suffix.length > 0) {
      if (namesArray.length + unknownCount > 1) {
        resultText += ` are ${suffix}`;
      } else {
        resultText += ` is ${suffix}`;
      }
    }
    return resultText;
  }

  private replaceLastCommaWithAnd(str: string): string {
    return str.trim().replace(/,([^,]*)$/, ' and $1').split('  ').join(' ');
  }
}
