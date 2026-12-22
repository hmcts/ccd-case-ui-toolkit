import { waitForAsync } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { AbstractAppConfig } from '../../../app.config';
import { UserInfo } from '../../domain/user/user-info.model';
import { HttpService } from '../../services/http';
import { CurrentUserService } from '../session/current-user.service';
import { SessionStorageService } from '../session/session-storage.service';
import { ActivityService } from './activity.service';

let httpService: any;
let appConfig: any;
let activityService: ActivityService;
let sessionStorageService: any;

const response = {
  map: () => ({})
};

describe('ActivityService', () => {
  beforeEach(waitForAsync(() => {
    appConfig = jasmine.createSpyObj<AbstractAppConfig>('appConfig', ['getActivityUrl']);
    appConfig.getActivityUrl.and.returnValue('someUrl');
    sessionStorageService = jasmine.createSpyObj<SessionStorageService>('sessionStorageService', ['getItem', 'setItem']);
    sessionStorageService.setItem.and.callFake((_key: string, value: string) => sessionStorageService.getItem.and.returnValue(value));
    httpService = jasmine.createSpyObj<HttpService>('httpService', ['get', 'post']);
    httpService.get.and.returnValue(of(response));
    httpService.post.and.returnValue(of(response));
    sessionStorageService.getItem.and.returnValue('{"id":"user-1"}');

    activityService = new ActivityService(httpService, appConfig, sessionStorageService);
  }));

  afterEach(() => {
    activityService.ngOnDestroy();
    CurrentUserService.resetUserDetails();
  });

  it('migrates a legacy token when activity starts before the session guard', () => {
    sessionStorageService.getItem.and.returnValue('{"uid":"user-1","token":"Bearer legacy"}');

    activityService.verifyUserIsAuthorized();

    expect(httpService.get.calls.mostRecent().args[1].headers.get('Authorization')).toBe('Bearer legacy');
    expect(sessionStorageService.getItem('userDetails')).toBe('{"uid":"user-1"}');
    expect(activityService.getOptions().headers.get('Authorization')).toBe('Bearer legacy');
  });

  it('rechecks an initial 401 once the host restores a token after reload', () => {
    httpService.get.and.returnValues(throwError(() => ({ status: 401 })), of(response));

    activityService.verifyUserIsAuthorized();
    expect(httpService.get.calls.mostRecent().args[1].headers.has('Authorization')).toBeFalse();
    expect(activityService.isEnabled).toBeFalsy();

    CurrentUserService.writeUserInfo(sessionStorageService, { id: 'user-1', token: 'Bearer fresh' } as UserInfo);
    activityService.verifyUserIsAuthorized();

    expect(httpService.get).toHaveBeenCalledTimes(2);
    expect(httpService.get.calls.mostRecent().args[1].headers.get('Authorization')).toBe('Bearer fresh');
    expect(sessionStorageService.getItem('userDetails')).toBe('{"id":"user-1"}');
    expect(activityService.isEnabled).toBeTrue();
  });

  it('publishes readiness when credentials change and replays the current value', () => {
    const nextProbe = new Subject();
    httpService.get.and.returnValues(of(response), nextProbe);
    const readiness: boolean[] = [];
    const subscription = activityService.enabled$.subscribe(enabled => readiness.push(enabled));
    activityService.verifyUserIsAuthorized();

    CurrentUserService.writeUserInfo(sessionStorageService, { id: 'user-1', token: 'Bearer fresh' } as UserInfo);
    expect(readiness).toEqual([false, true, false]);

    nextProbe.next(response);
    expect(readiness).toEqual([false, true, false, true]);
    const lateListener = jasmine.createSpy('readiness');
    activityService.enabled$.subscribe(lateListener).unsubscribe();
    expect(lateListener).toHaveBeenCalledOnceWith(true);
    subscription.unsubscribe();
  });

  it('ignores an old probe response after the host supplies a credential', () => {
    const initialProbe = new Subject();
    httpService.get.and.returnValues(initialProbe, of(response));
    activityService.verifyUserIsAuthorized();

    CurrentUserService.writeUserInfo(sessionStorageService, { id: 'user-1', token: 'Bearer fresh' } as UserInfo);
    initialProbe.error({ status: 403 });

    expect(activityService.isEnabled).toBeTrue();
  });

  it('should access AppConfig and HttpService for getActivities', () => {
    activityService.getActivities('1111');
    expect(httpService.get).toHaveBeenCalled();
    expect(appConfig.getActivityUrl).toHaveBeenCalled();
  });

  it('should not throw when session storage contains invalid JSON', () => {
    sessionStorageService.getItem.and.returnValue('{not-json');

    expect(() => activityService.getActivities('1111')).not.toThrow();
    expect(httpService.get).toHaveBeenCalled();
  });

  it('should access AppConfig and HttpService for getActivities', () => {
    httpService = jasmine.createSpyObj<HttpService>('httpService', ['get', 'post']);
    httpService.get.and.throwError('Error');

    activityService.getActivities('1111');
    expect(httpService.get).not.toHaveBeenCalled();
    expect(appConfig.getActivityUrl).toHaveBeenCalled();
  });

  it('should access AppConfig and HttpService for postActivity', () => {
    activityService.postActivity('1111', 'edit');
    expect(httpService.post).toHaveBeenCalled();
    expect(appConfig.getActivityUrl).toHaveBeenCalled();
  });

  it('should verify user authorization once', () => {
    activityService.verifyUserIsAuthorized();
    activityService.verifyUserIsAuthorized();

    expect(httpService.get).toHaveBeenCalledTimes(1);
    expect(activityService.isEnabled).toBeTruthy();
  });

  it('should return not enabled when activity url is emty', () => {
    appConfig.getActivityUrl.and.returnValue('');
    activityService.verifyUserIsAuthorized();

    expect(activityService.isEnabled).toBeFalsy();
  });

  it('should return enabled when activity url is not emty', () => {
    appConfig.getActivityUrl.and.returnValue('www');
    activityService.verifyUserIsAuthorized();

    expect(activityService.isEnabled).toBeTruthy();
  });

  it('should return not enabled when 403', () => {
    const error = {
      status: 403
    };
    httpService.get.and.returnValue(throwError(error));

    activityService.verifyUserIsAuthorized();

    expect(activityService.isEnabled).toBeFalsy();
  });

  it('should return enabled when error different than 403', () => {
    const error = {
      status: 400
    };
    httpService.get.and.returnValue(throwError(error));

    activityService.verifyUserIsAuthorized();

    expect(activityService.isEnabled).toBeTruthy();
  });
});
