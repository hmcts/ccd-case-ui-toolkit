import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable, Subscription } from 'rxjs';
import { distinctUntilChanged, map } from 'rxjs/operators';

import { AbstractAppConfig } from '../../../app.config';
import { Activity } from '../../domain/activity/activity.model';
import { HttpError } from '../../domain/http/http-error.model';
import { HttpErrorService, HttpService, OptionsType } from '../http';
import { StructuredLoggerService } from '../logging';
import { SessionStorageService } from '../session';
import { CurrentUserService } from '../session/current-user.service';

// @dynamic
@Injectable()
export class ActivityService implements OnDestroy {
  public static get ACTIVITY_VIEW() { return 'view'; }
  public static get ACTIVITY_EDIT() { return 'edit'; }

  private readonly logger = new StructuredLoggerService();
  private readonly authorization = new BehaviorSubject(false);
  public readonly enabled$ = this.authorization.pipe(distinctUntilChanged());

  constructor(
    private readonly http: HttpService,
    private readonly appConfig: AbstractAppConfig,
    private readonly sessionStorageService: SessionStorageService
  ) {}

  public get isEnabled(): boolean {
    return Boolean(this.activityUrl()) && this.authorization.value;
  }
  public static readonly DUMMY_CASE_REFERENCE = '0';

  private checkedCredentials?: { userId: string | null; token: string | null };
  private authorizationRequest?: Subscription;
  private credentialChanges?: Subscription;

  private static handleHttpError(response: HttpErrorResponse): HttpError {
    const error: HttpError = HttpErrorService.convertToHttpError(response);
    if (response?.status !== error.status) {
      error.status = response.status;
    }
    return error;
  }

  public getOptions(): OptionsType {
    const token = CurrentUserService.getTransientToken(this.sessionStorageService);
    let headers = new HttpHeaders().set('Content-Type', 'application/json');
    if (token) {
      headers = headers.set('Authorization', token);
    }
    return {
      headers,
      withCredentials: true,
      observe: 'body',
    };
  }

  public getActivities(...caseId: string[]): Observable<Activity[]> {
    try {
      const options = this.getOptions();
      const url = `${this.activityUrl()}/cases/${caseId.join(',')}/activity`;
      return this.http
        .get(url, options, false, ActivityService.handleHttpError)
        .pipe(
          map(response => response)
        );
    } catch (error) {
      this.logUserMayNotBeAuthenticated(error);
    }
  }

  public postActivity(caseId: string, activity: string): Observable<Activity[]> {
    try {
      const options = this.getOptions();
      const url = `${this.activityUrl()}/cases/${caseId}/activity`;
      const body = { activity };
      return this.http
        .post(url, body, options, false)
        .pipe(
          map(response => response)
        );
    } catch (error) {
      this.logUserMayNotBeAuthenticated(error);
    }
  }

  public verifyUserIsAuthorized(): void {
    // A host can restore its bearer token after the first activity check on reload.
    this.credentialChanges ??= CurrentUserService.credentialsChanged$.subscribe(change => {
      if (change === 'cleared') {
        this.clearAuthorization();
      } else {
        this.checkAuthorization();
      }
    });
    this.checkAuthorization();
  }

  public ngOnDestroy(): void {
    this.credentialChanges?.unsubscribe();
    this.clearAuthorization();
    this.authorization.complete();
  }

  private checkAuthorization(): void {
    const user = CurrentUserService.readUserInfo(this.sessionStorageService);
    if (!user || !this.activityUrl()) {
      this.clearAuthorization();
      return;
    }

    const userId = user.id || user.uid || null;
    const token = CurrentUserService.getTransientToken(this.sessionStorageService);
    if (this.checkedCredentials?.userId === userId && this.checkedCredentials.token === token) {
      return;
    }

    // Cancel an earlier probe so a response for its credentials cannot override the new result.
    this.clearAuthorization();
    const request = this.getActivities(ActivityService.DUMMY_CASE_REFERENCE);
    if (request) {
      this.checkedCredentials = { userId, token };
      this.authorizationRequest = request.subscribe({
        next: () => this.authorization.next(true),
        error: error => this.authorization.next(error.status !== 401 && error.status !== 403)
      });
    }
  }

  private clearAuthorization(): void {
    this.authorizationRequest?.unsubscribe();
    this.authorizationRequest = undefined;
    this.checkedCredentials = undefined;
    // Stop polling for the previous credentials before starting the next probe.
    this.authorization.next(false);
  }

  private activityUrl(): string {
    return this.appConfig.getActivityUrl();
  }

  private logUserMayNotBeAuthenticated(error: unknown): void {
    this.logger.error('User may not be authenticated. Activity request was not sent.', { error });
  }
}
