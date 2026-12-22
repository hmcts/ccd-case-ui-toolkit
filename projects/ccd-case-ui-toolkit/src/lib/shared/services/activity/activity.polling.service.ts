import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { concat, defer, EMPTY, Observable, Subject, Subscription, timer } from 'rxjs';
import { catchError, repeat, retry, switchMap } from 'rxjs/operators';
import { AbstractAppConfig } from '../../../app.config';
import { Activity } from '../../domain/activity/activity.model';
import { StructuredLoggerService } from '../logging';
import { ActivityService } from './activity.service';

interface PollingOptions {
  interval: number;
  attempts?: number;
  exponentialUnit?: number;
}

// @dynamic
@Injectable()
export class ActivityPollingService implements OnDestroy {
  private readonly logger = new StructuredLoggerService();

  private readonly listeners = new Map<string, Set<Subject<Activity>>>();
  private readonly pendingRequests = new Set<string>();
  private readonly activeBatches = new Map<Set<string>, Subscription>();
  private currentTimeoutHandle: ReturnType<typeof setTimeout> | undefined;
  private readonly authorizationSubscription: Subscription;
  private readonly pollConfig: PollingOptions;
  private readonly batchCollectionDelayMs: number;
  private readonly maxRequestsPerBatch: number;

  constructor(private readonly activityService: ActivityService, private readonly ngZone: NgZone, private readonly config: AbstractAppConfig) {
    this.pollConfig = {
      interval: config.getActivityNexPollRequestMs(),
      attempts: config.getActivityRetry()
    };
    this.batchCollectionDelayMs = config.getActivityBatchCollectionDelayMs();
    this.maxRequestsPerBatch = config.getActivityMaxRequestPerBatch();
    this.authorizationSubscription = this.enabled$.subscribe(enabled => {
      if (enabled) {
        this.listeners.forEach((_listeners, caseId) => this.queueRequest(caseId));
      } else {
        // Mounted displays keep their registrations while the credential probe runs.
        this.stopPolling();
      }
    });
  }

  public get enabled$(): Observable<boolean> {
    return this.activityService.enabled$;
  }

  public get isEnabled(): boolean {
    return this.activityService.isEnabled;
  }

  public subscribeToActivity(caseId: string, done: (activity: Activity) => void): Subject<Activity> {
    const subject = new Subject<Activity>();
    const caseListeners = this.listeners.get(caseId) ?? new Set<Subject<Activity>>();
    this.listeners.set(caseId, caseListeners);
    caseListeners.add(subject);
    subject.subscribe({
      next: done,
      complete: () => this.removeListener(caseId, subject)
    });
    // A failed batch can leave mounted listeners behind. A new listener can restart polling for all of them.
    if (this.isEnabled && !this.pendingRequests.has(caseId) && !Array.from(this.activeBatches.keys()).some(batch => batch.has(caseId))) {
      this.queueRequest(caseId);
    }
    return subject;
  }

  public stopPolling(): void {
    this.clearBatchTimer();
    this.pendingRequests.clear();
    this.activeBatches.forEach(subscription => subscription.unsubscribe());
    this.activeBatches.clear();
  }

  public ngOnDestroy(): void {
    this.authorizationSubscription.unsubscribe();
    this.stopPolling();
    this.listeners.forEach(caseListeners => caseListeners.forEach(listener => listener.complete()));
  }

  public flushRequests(): void {
    this.clearBatchTimer();

    if (!this.isEnabled || !this.pendingRequests.size) {
      return;
    }

    const caseIds = new Set(this.pendingRequests);
    this.pendingRequests.clear();
    this.performBatchRequest(caseIds);
  }

  public pollActivities(...caseIds: string[]): Observable<Activity[]> {
    if (!this.isEnabled) {
      return EMPTY;
    }

    return this.polling(this.activityService.getActivities(...caseIds), this.pollConfig);
  }

  public postViewActivity(caseId: string): Observable<Activity[]> {
    return this.postActivity(caseId, ActivityService.ACTIVITY_VIEW);
  }

  public postEditActivity(caseId: string): Observable<Activity[]> {
    return this.postActivity(caseId, ActivityService.ACTIVITY_EDIT);
  }

  protected performBatchRequest(caseIds: Set<string>): void {
    const subscription = new Subscription();
    this.activeBatches.set(caseIds, subscription);
    this.ngZone.runOutsideAngular(() => {
      // Build each request from the cases still registered in this batch.
      const request$ = defer(() => this.activityService.getActivities(Array.from(caseIds).join()) ?? EMPTY);
      subscription.add(this.polling(request$, this.pollConfig).subscribe({
        next: activities => this.handleBatchActivities(caseIds, activities),
        error: error => this.handleBatchError(caseIds, error)
      }));
    });
  }

  private handleBatchActivities(caseIds: Set<string>, activities: Activity[]): void {
    this.ngZone.run(() => {
      for (const activity of activities) {
        if (caseIds.has(activity.caseId)) {
          this.listeners.get(activity.caseId)?.forEach(listener => listener.next(activity));
        }
      }
    });
  }

  private handleBatchError(caseIds: Set<string>, error: unknown): void {
    this.ngZone.run(() => {
      this.activeBatches.delete(caseIds);
      this.logger.error('Error while polling activities.', { error });
    });
  }

  private postActivity(caseId: string, activityType: string): Observable<Activity[]> {
    if (!caseId) {
      return EMPTY;
    }

    const pollingConfig: PollingOptions = {
      ...this.pollConfig,
      interval: 5000 // inline with CCD Backend
    };

    // switchMap cancels the current request and its timer as soon as authorization is reset.
    const request$ = defer(() => this.activityService.postActivity(caseId, activityType) ?? EMPTY);
    const updates$ = this.polling(request$, pollingConfig).pipe(catchError(error => {
      this.logger.error('Error while posting activity.', { error });
      return EMPTY;
    }));
    return this.enabled$.pipe(switchMap(enabled => enabled
      ? new Observable<Activity[]>(subscriber => this.ngZone.runOutsideAngular(() => updates$.subscribe(subscriber)))
      : EMPTY));
  }

  private queueRequest(caseId: string): void {
    this.pendingRequests.add(caseId);
    if (this.pendingRequests.size >= this.maxRequestsPerBatch) {
      this.flushRequests();
    } else if (this.currentTimeoutHandle === undefined) {
      this.ngZone.runOutsideAngular(() => {
        this.currentTimeoutHandle = setTimeout(() => this.flushRequests(), this.batchCollectionDelayMs);
      });
    }
  }

  private removeListener(caseId: string, subject: Subject<Activity>): void {
    const caseListeners = this.listeners.get(caseId);
    if (!caseListeners?.delete(subject) || caseListeners.size) {
      return;
    }

    this.listeners.delete(caseId);
    this.pendingRequests.delete(caseId);
    if (!this.pendingRequests.size) {
      this.clearBatchTimer();
    }
    for (const [caseIds, subscription] of this.activeBatches) {
      if (caseIds.delete(caseId) && !caseIds.size) {
        subscription.unsubscribe();
        this.activeBatches.delete(caseIds);
      }
    }
  }

  private clearBatchTimer(): void {
    if (this.currentTimeoutHandle !== undefined) {
      clearTimeout(this.currentTimeoutHandle);
      this.currentTimeoutHandle = undefined;
    }
  }

  private polling<T>(request$: Observable<T>, options: PollingOptions): Observable<T> {
    const pollingOptions = {
      interval: options.interval,
      attempts: options.attempts ?? 9,
      exponentialUnit: options.exponentialUnit ?? 1000
    };

    return concat(
      request$,
      defer(() => timer(pollingOptions.interval).pipe(switchMap(() => request$))).pipe(repeat())
    ).pipe(
      // Preserve consecutive-failure retry behaviour using the current RxJS retry config.
      retry({
        count: pollingOptions.attempts,
        delay: (_error, retryCount) => timer(this.getExponentialRetryDelay(retryCount, pollingOptions.exponentialUnit)),
        resetOnSuccess: true
      })
    );
  }

  private getExponentialRetryDelay(consecutiveErrorsCount: number, exponentialUnit: number): number {
    return Math.pow(2, consecutiveErrorsCount - 1) * exponentialUnit;
  }
}
