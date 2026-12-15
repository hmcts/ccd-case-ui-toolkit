import { Observable, of, throwError } from 'rxjs';
import { AbstractAppConfig } from '../../../app.config';
import { HttpService } from '../http';
import { CurrentUserService, SessionStorageService } from '../session';
import { ActivityService } from './activity.service';
import { MODES } from './utils';

let httpService: any;
let appConfig: any;
let activityService: ActivityService;
let sessionStorageService: any;

const response = {
  map: () => ({})
};

describe('ActivityService', () => {
  beforeEach((() => {
    appConfig = jasmine.createSpyObj<AbstractAppConfig>('appConfig', ['getActivityUrl']);
    appConfig.getActivityUrl.and.returnValue('someUrl');
    sessionStorageService = jasmine.createSpyObj<SessionStorageService>('sessionStorageService', ['getItem']);
    httpService = jasmine.createSpyObj<HttpService>('httpService', ['get', 'post']);
    httpService.get.and.returnValue(of(response));
    httpService.post.and.returnValue(of(response));
    sessionStorageService.getItem.and.returnValue('{"token":"any"}');

    activityService = new ActivityService(httpService, appConfig, sessionStorageService);
  }));

  it('should default to off', () => {
    expect(activityService.mode).toEqual(MODES.off);
  });

   describe('when activity tracking is turned off', () => {
    // It should default to "off" so no need for a beforeEach() here...
    it('should indicate the service is disabled', () => {
      expect(activityService.isEnabled).toBeFalsy();
    });
    it('should not verify user authorization', () => {
      activityService.verifyUserIsAuthorized();
      expect(httpService.get).toHaveBeenCalledTimes(0);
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

  describe('when activity tracking is set to "polling"', () => {
    beforeEach(() => {
      activityService.mode = MODES.polling;
    });

    it('should access AppConfig and HttpService for getActivities', () => {
      activityService.getActivities('1111');
      expect(httpService.get).toHaveBeenCalled();
      expect(appConfig.getActivityUrl).toHaveBeenCalled();
    });
    it('should accesss AppConfig and HttpService for postActivity', () => {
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
  });

  describe('when activity url is empty', () => {
    beforeEach(() => {
      appConfig.getActivityUrl.and.returnValue('');
      activityService['userAuthorised'] = true;
      activityService.mode = MODES.polling;
    });

    it('should not be enabled', () => {
      expect(activityService.isEnabled).toBeFalsy();
    });
  });

  describe('when an error is returned while verifying the user is authorised', () => {
    const goError = (status: number): void => {
      const error = { status };
      httpService.get.and.returnValue(throwError(error));
      activityService.mode = MODES.polling;
    };

     it('should not be enabled when the error is 401', () => {
      goError(401);
      expect(activityService.isEnabled).toBeFalsy();
    });
    it('should not be enabled when the error is 403', () => {
      goError(403);
      expect(activityService.isEnabled).toBeFalsy();
    });
    it('should be enabled when the error is something other than 401 or 403', () => {
      goError(400);
      expect(activityService.isEnabled).toBeTruthy();
    });
  });
});

  it('should access AppConfig and HttpService for postActivity', () => {
    activityService.postActivity('1111', 'edit');
    expect(httpService.post).toHaveBeenCalled();
    expect(appConfig.getActivityUrl).toHaveBeenCalled();
  });

  it('should verify user authorization once', () => {
    activityService.mode = MODES.polling;
    activityService.verifyUserIsAuthorized();
    activityService.verifyUserIsAuthorized();

    expect(httpService.get).toHaveBeenCalledTimes(1);
    expect(activityService.isEnabled).toBeTruthy();
  });

  it('should return enabled when activity url is not emty', () => {
    appConfig.getActivityUrl.and.returnValue('www');
    activityService['userAuthorised'] = true;
    activityService.mode = MODES.polling;

    expect(activityService.isEnabled).toBeTruthy();
  });

  it('should return enabled when error different than 403', () => {
    const error = {
      status: 400
    };
    httpService.get.and.returnValue(throwError(error));

    activityService.mode = MODES.polling;
    activityService.verifyUserIsAuthorized();

    expect(activityService.isEnabled).toBeTruthy();
  });

});

// Cover the interaction between activity modes and the current user session.
describe('ActivityService current user session', () => {
  let storage: any;
  let http: any;
  let service: ActivityService;

  beforeEach(() => {
    CurrentUserService.resetUserDetails();
    storage = jasmine.createSpyObj('storage', ['getItem', 'setItem']);
    storage.getItem.and.returnValue(JSON.stringify({ id: 'user-1' }));
    http = jasmine.createSpyObj('http', ['get', 'post']);
    http.get.and.returnValue(of([]));
    const config = jasmine.createSpyObj('config', ['getActivityUrl']);
    config.getActivityUrl.and.returnValue('/activity');
    service = new ActivityService(http, config, storage);
  });

  afterEach(() => CurrentUserService.resetUserDetails());

  for (const mode of [MODES.polling, MODES.socket, MODES.socketLongPoll]) {
    it(`does not enable ${mode} without a valid user session`, () => {
      storage.getItem.and.returnValue(null);
      service.mode = mode;
      expect(service.isEnabled).toBeFalsy();
      expect(http.get).not.toHaveBeenCalled();
    });
  }

  for (const mode of [MODES.socket, MODES.socketLongPoll]) {
    it(`enables ${mode} without making a polling authorization request`, () => {
      service.mode = mode;
      expect(service.isEnabled).toBeTruthy();
      expect(http.get).not.toHaveBeenCalled();
    });
  }

  it('can verify polling authorization after the user session becomes available', () => {
    storage.getItem.and.returnValue(null);
    service.mode = MODES.polling;
    storage.getItem.and.returnValue(JSON.stringify({ id: 'user-1' }));
    service.verifyUserIsAuthorized();
    expect(service.isEnabled).toBeTruthy();
    expect(http.get).toHaveBeenCalledTimes(1);
  });

  it('uses the in-memory token for the current user', () => {
    CurrentUserService.writeUserInfo(storage, { id: 'user-1', token: 'Bearer current', forename: 'Test', surname: 'User', email: 'test@example.com', active: true, roles: [] });
    expect(service.getOptions().headers.get('Authorization')).toBe('Bearer current');
    expect(service.getOptions().withCredentials).toBe(true);
  });

  it('does not reuse a token stored in the legacy session record', () => {
    storage.getItem.and.returnValue(JSON.stringify({ id: 'user-1', token: 'Bearer stale' }));
    expect(service.getOptions().headers.has('Authorization')).toBe(false);
    expect(service.getOptions().withCredentials).toBe(true);
  });
});
