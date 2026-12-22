import { NgZone } from '@angular/core';
import { fakeAsync, tick } from '@angular/core/testing';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { ActivityPollingService } from './activity.polling.service';
import { ActivityService } from './activity.service';

const CASE_ID = '22';
const CASES = ['111', '222', '333'];

let ngZone: any;
let activityService: any;
let activityPollingService: ActivityPollingService;
let appConfig;
let enabled: BehaviorSubject<boolean>;

describe('ActivityPollingService', () => {
  beforeEach(() => {
    ngZone = jasmine.createSpyObj<NgZone>('ngZone', ['run', 'runOutsideAngular']);
    ngZone.run.and.callFake((fn: () => void) => fn());
    ngZone.runOutsideAngular.and.callFake((fn: () => void) => fn());

    activityService = jasmine.createSpyObj<ActivityService>('activityService', ['getActivities', 'postActivity']);
    activityService.getActivities.and.returnValue(of());
    activityService.postActivity.and.returnValue(of());
    enabled = new BehaviorSubject(true);
    activityService.enabled$ = enabled;
    Object.defineProperty(activityService, 'isEnabled', { get: () => enabled.value });

    appConfig = jasmine.createSpyObj('AppConfig', ['getActivityMaxRequestPerBatch', 'getActivityBatchCollectionDelayMs',
                                                    'getActivityNexPollRequestMs', 'getActivityRetry']);
    appConfig.getActivityBatchCollectionDelayMs.and.returnValue(1);
    appConfig.getActivityMaxRequestPerBatch.and.returnValue(25);
    appConfig.getActivityNexPollRequestMs.and.returnValue(5000);
    appConfig.getActivityRetry.and.returnValue(5);

    activityPollingService = new ActivityPollingService(activityService, ngZone, appConfig);
  });

  afterEach(() => activityPollingService.ngOnDestroy());

  it('should access activityService for pollActivities', () => {
    activityPollingService.pollActivities(...CASES);
    expect(activityService.getActivities).toHaveBeenCalledWith(...CASES);
  });

  it('should keep polling at the configured interval', fakeAsync(() => {
    let pollCount = 0;
    activityService.getActivities.and.returnValue(of([]));

    const subscription = activityPollingService.pollActivities(...CASES).subscribe(() => pollCount++);

    expect(pollCount).toEqual(1);

    tick(4999);
    expect(pollCount).toEqual(1);

    tick(1);
    expect(pollCount).toEqual(2);

    subscription.unsubscribe();
  }));

  it('should retry failed polling requests before surfacing the error', fakeAsync(() => {
    const expectedError = new Error('Polling failed');
    let actualError: Error;
    appConfig.getActivityRetry.and.returnValue(1);
    activityPollingService = new ActivityPollingService(activityService, ngZone, appConfig);
    activityService.getActivities.and.returnValue(throwError(() => expectedError));

    const subscription = activityPollingService.pollActivities(CASE_ID).subscribe({
      error: (error) => actualError = error
    });

    expect(actualError).toBeUndefined();

    tick(999);
    expect(actualError).toBeUndefined();

    tick(1);
    expect(actualError).toBe(expectedError);

    subscription.unsubscribe();
  }));

  it('should resume reads on reauthorization after polling retries are exhausted', fakeAsync(() => {
    const expectedError = new Error('Polling failed');
    const handler = jasmine.createSpy('handler');
    activityPollingService.ngOnDestroy();
    appConfig.getActivityRetry.and.returnValue(0);
    activityPollingService = new ActivityPollingService(activityService, ngZone, appConfig);
    activityService.getActivities.and.returnValue(throwError(() => expectedError));
    spyOn(console, 'log');
    const listener = activityPollingService.subscribeToActivity(CASE_ID, handler);
    tick(1);
    expect(handler).not.toHaveBeenCalled();

    enabled.next(false);
    const activity = { caseId: CASE_ID };
    activityService.getActivities.and.returnValue(of([activity]));
    enabled.next(true);
    tick(1);

    expect(handler).toHaveBeenCalledOnceWith(activity);
    listener.complete();
  }));

  it('should ignore returned activities for cases outside the current batch', () => {
    const handler = jasmine.createSpy('handler');
    const expectedActivity = { caseId: CASE_ID };
    const activityOutsideBatch = { caseId: 'outside-batch' };
    activityService.getActivities.and.returnValue(of([expectedActivity, activityOutsideBatch]));
    activityPollingService.subscribeToActivity(CASE_ID, handler);
    expect(() => activityPollingService.flushRequests()).not.toThrow();

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith(expectedActivity);

    activityPollingService.stopPolling();
  });

  it('should restart reads for both displays when a second display registers after the batch exhausts its retries', fakeAsync(() => {
    activityPollingService.ngOnDestroy();
    appConfig.getActivityRetry.and.returnValue(1);
    activityPollingService = new ActivityPollingService(activityService, ngZone, appConfig);
    activityService.getActivities.and.returnValue(throwError(() => new Error('Polling failed')));
    spyOn(console, 'log');
    const firstHandler = jasmine.createSpy('first display');
    const secondHandler = jasmine.createSpy('second display');
    const firstDisplay = activityPollingService.subscribeToActivity(CASE_ID, firstHandler);
    tick(6001);

    expect(activityService.getActivities).toHaveBeenCalledTimes(2);
    expect(firstHandler).not.toHaveBeenCalled();

    const activity = { caseId: CASE_ID };
    activityService.getActivities.and.returnValue(of([activity]));
    const secondDisplay = activityPollingService.subscribeToActivity(CASE_ID, secondHandler);
    tick(1);

    expect(activityService.getActivities).toHaveBeenCalledTimes(3);
    expect(firstHandler).toHaveBeenCalledOnceWith(activity);
    expect(secondHandler).toHaveBeenCalledOnceWith(activity);

    firstDisplay.complete();
    secondDisplay.complete();
  }));

  it('should keep polling for a second display of the same case when the first closes', fakeAsync(() => {
    const caseId = 'case-1';
    const activity = { caseId };
    activityService.getActivities.and.returnValue(of([activity]));
    const firstHandler = jasmine.createSpy('first display');
    const secondHandler = jasmine.createSpy('second display');
    const firstSubject = activityPollingService.subscribeToActivity(caseId, firstHandler);

    activityPollingService.flushRequests();

    const secondSubject = activityPollingService.subscribeToActivity(caseId, secondHandler);
    firstSubject.complete();
    tick(5000);

    expect(firstHandler).toHaveBeenCalledOnceWith(activity);
    expect(secondHandler).toHaveBeenCalledOnceWith(activity);
    expect(activityService.getActivities).toHaveBeenCalledTimes(2);

    secondSubject.complete();
  }));

  it('should remove a pending completed subject before subscribing to the same case again', fakeAsync(() => {
    const firstHandler = jasmine.createSpy('firstHandler');
    const secondHandler = jasmine.createSpy('secondHandler');
    const caseId = 'case-1';

    const firstSubject = activityPollingService.subscribeToActivity(caseId, firstHandler);

    firstSubject.complete();
    activityPollingService.stopPolling();

    const secondSubject = activityPollingService.subscribeToActivity(caseId, secondHandler);

    expect(secondSubject).not.toBe(firstSubject);

    tick(1);

    expect(activityService.getActivities).toHaveBeenCalledWith(caseId);

    activityPollingService.stopPolling();
  }));

  it('should access activityService for subscribe', () => {
    activityPollingService.subscribeToActivity('111', () => ({}));
    activityPollingService.subscribeToActivity('222', () => ({}));
    activityPollingService.subscribeToActivity('333', () => ({}));
    activityPollingService.subscribeToActivity('111', () => ({}));

    activityPollingService.flushRequests();

    expect(activityService.getActivities).toHaveBeenCalledWith('111,222,333');

    activityPollingService.subscribeToActivity('444', () => ({}));
    activityPollingService.subscribeToActivity('555', () => ({}));

    activityPollingService.flushRequests();

    expect(activityService.getActivities).toHaveBeenCalledWith('444,555');
  });

  it('should access activityService to post view activities', () => {
    activityPollingService.postViewActivity(CASE_ID).subscribe().unsubscribe();
    expect(activityService.postActivity).toHaveBeenCalledWith(CASE_ID, ActivityService.ACTIVITY_VIEW);
  });

  it('should not access activityService to post view activities if disabled', () => {
    enabled.next(false);
    activityPollingService.postViewActivity(CASE_ID).subscribe().unsubscribe();

    expect(activityService.postActivity).not.toHaveBeenCalled();
  });

  it('should access activityService to post edit activities', () => {
    activityPollingService.postEditActivity(CASE_ID).subscribe().unsubscribe();
    expect(activityService.postActivity).toHaveBeenCalledWith(CASE_ID, ActivityService.ACTIVITY_EDIT);
  });

  it('should not access activityService to post edit activities if disabled', () => {
    enabled.next(false);
    activityPollingService.postEditActivity(CASE_ID).subscribe().unsubscribe();

    expect(activityService.postActivity).not.toHaveBeenCalled();
  });

  it('should not access activityService for pollActivities when disabled', () => {
    enabled.next(false);
    activityPollingService.pollActivities('');

    expect(activityService.getActivities).not.toHaveBeenCalled();
  });

  it('should not access activityService for pollActivities when disabled', () => {
    enabled.next(false);
    activityPollingService.subscribeToActivity('222', () => ({}));

    expect(ngZone.runOutsideAngular).not.toHaveBeenCalled();
  });

  it('should clear pending requests and timer after flushRequests is called', () => {
    activityPollingService.subscribeToActivity('222', () => ({}));
    expect(ngZone.runOutsideAngular).toHaveBeenCalled();

    activityPollingService.flushRequests();
    expect(activityPollingService['pendingRequests'].size).toEqual(0);
    expect(activityPollingService['currentTimeoutHandle']).toBeUndefined();
  });

  it('should return is enabled when activity service is enabled', () => {
    expect(activityPollingService.isEnabled).toBe(true);
  });

  it('should return is disabled when activity service is disabled', () => {
    enabled.next(false);

    expect(activityPollingService.isEnabled).toBe(false);
  });

  it('should unsubscribe', () => {
    const cancel = jasmine.createSpy('cancel request');
    activityService.getActivities.and.returnValue(new Observable(() => cancel));
    activityPollingService.subscribeToActivity('222', () => ({}));
    activityPollingService.flushRequests();

    activityPollingService.stopPolling();

    expect(cancel).toHaveBeenCalledTimes(1);
  });

  [ActivityService.ACTIVITY_VIEW, ActivityService.ACTIVITY_EDIT].forEach(type => {
    it(`should start ${type} updates on late authorization and replace the previous request on credential changes`, fakeAsync(() => {
      enabled.next(false);
      const cancel = jasmine.createSpy('cancel request');
      activityService.postActivity.and.returnValues(new Observable(() => cancel), of([]));
      const updates = type === ActivityService.ACTIVITY_VIEW
        ? activityPollingService.postViewActivity(CASE_ID)
        : activityPollingService.postEditActivity(CASE_ID);
      const subscription = updates.subscribe();
      expect(activityService.postActivity).not.toHaveBeenCalled();

      enabled.next(true);
      expect(activityService.postActivity).toHaveBeenCalledOnceWith(CASE_ID, type);
      enabled.next(false);
      expect(cancel).toHaveBeenCalledTimes(1);
      tick(5000);
      expect(activityService.postActivity).toHaveBeenCalledTimes(1);

      enabled.next(true);
      expect(activityService.postActivity).toHaveBeenCalledTimes(2);
      subscription.unsubscribe();
      enabled.next(false);
      enabled.next(true);
      tick(5000);
      expect(activityService.postActivity).toHaveBeenCalledTimes(2);
    }));
  });

  it('should restart batched reads for mounted listeners only', fakeAsync(() => {
    enabled.next(false);
    const firstHandler = jasmine.createSpy('first display');
    const secondHandler = jasmine.createSpy('second display');
    const firstDisplay = activityPollingService.subscribeToActivity(CASE_ID, firstHandler);
    const secondDisplay = activityPollingService.subscribeToActivity(CASE_ID, secondHandler);
    const otherDisplay = activityPollingService.subscribeToActivity('333', () => ({}));
    const activity = { caseId: CASE_ID };
    activityService.getActivities.and.returnValue(of([activity]));
    tick(1);
    expect(activityService.getActivities).not.toHaveBeenCalled();

    enabled.next(true);
    tick(1);
    expect(activityService.getActivities).toHaveBeenCalledOnceWith('22,333');
    expect(firstHandler).toHaveBeenCalledOnceWith(activity);
    expect(secondHandler).toHaveBeenCalledOnceWith(activity);

    enabled.next(false);
    firstDisplay.complete();
    otherDisplay.complete();
    tick(5000);
    expect(activityService.getActivities).toHaveBeenCalledTimes(1);

    enabled.next(true);
    tick(1);
    expect(activityService.getActivities.calls.mostRecent().args).toEqual([CASE_ID]);
    expect(firstHandler).toHaveBeenCalledTimes(1);
    expect(secondHandler).toHaveBeenCalledTimes(2);
    secondDisplay.complete();
    tick(5000);
    expect(activityService.getActivities).toHaveBeenCalledTimes(2);
  }));
});
