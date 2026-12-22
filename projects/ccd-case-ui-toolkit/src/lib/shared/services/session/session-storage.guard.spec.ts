import { Router } from '@angular/router';
import { CurrentUserService } from './current-user.service';
import { SessionStorageGuard } from './session-storage.guard';
import { SessionStorageService } from './session-storage.service';

describe('SessionStorageGuard', () => {
  let sessionStorageService: jasmine.SpyObj<SessionStorageService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    sessionStorageService = jasmine.createSpyObj<SessionStorageService>('SessionStorageService', ['getItem', 'setItem']);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
  });

  afterEach(() => CurrentUserService.resetUserDetails());

  it('should allow activation when no userDetails are present', () => {
    sessionStorageService.getItem.and.returnValue(null);
    const guard = new SessionStorageGuard(sessionStorageService, router);

    expect(guard.canActivate()).toBe(true);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should allow activation when userDetails contains valid JSON', () => {
    sessionStorageService.getItem.and.returnValue('{"id":"123"}');
    const guard = new SessionStorageGuard(sessionStorageService, router);

    expect(guard.canActivate()).toBe(true);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('retains the legacy token in memory while removing sensitive fields from session storage', () => {
    sessionStorageService.getItem.and.returnValue('{"id":"123","token":"secret","sub":"subject","roles":[],"roleAssignmentInfo":[{"jurisdiction":"IA"}]}');
    const guard = new SessionStorageGuard(sessionStorageService, router);

    expect(guard.canActivate()).toBe(true);
    expect(sessionStorageService.setItem).toHaveBeenCalledWith('userDetails', '{"id":"123","roles":[],"roleAssignmentInfo":[{"jurisdiction":"IA"}]}');
    sessionStorageService.getItem.and.returnValue(sessionStorageService.setItem.calls.mostRecent().args[1]);
    expect(CurrentUserService.getTransientToken(sessionStorageService)).toBe('secret');

    sessionStorageService.getItem.and.returnValue('{"id":"other-user"}');
    expect(CurrentUserService.getTransientToken(sessionStorageService)).toBeNull();
  });

  it('should log via injected logger and navigate to custom route on invalid JSON', () => {
    const logger = jasmine.createSpy('logger');
    sessionStorageService.getItem.and.returnValue('{bad-json');
    const guard = new SessionStorageGuard(sessionStorageService, router, '/custom-session-error', logger);

    expect(guard.canActivate()).toBe(false);
    expect(logger).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/custom-session-error']);
  });

  it('should log to console and navigate to default route on invalid JSON without logger', () => {
    spyOn(console, 'error');
    sessionStorageService.getItem.and.returnValue('{bad-json');
    const guard = new SessionStorageGuard(sessionStorageService, router);

    expect(guard.canActivate()).toBe(false);
    expect(console.error).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/session-error']);
  });
});
