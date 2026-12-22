/* istanbul ignore file */

// tslint:disable:variable-name
export interface AccessManagementBasicViewMockModel {
  active?: boolean;
  basicFields?: {
    caseNameHmctsInternal?: string,
    caseManagementLocation?: {
      baseLocation?: number
    }
  };
  accessProcess?: string;
}

export interface AccessManagementRequestReviewMockModel {
  active?: boolean;
  details?: {
    caseName: string;
    caseReference: string;
    dateSubmitted: string;
    requestFrom: string;
    reasonForCaseAccess: string;
  };
  accessProcess?: string;
}

// Angular uses this class object as the DI token. Both package entry points
// must export this same declaration so a provider registered through either can be injected.
export abstract class AbstractAppConfig {
  public abstract load(): Promise<void>;
  public abstract getLoginUrl(): string;
  public abstract getApiUrl(): string;
  public abstract getCaseDataUrl(): string;
  public abstract getDocumentManagementUrl(): string;
  public abstract getDocumentManagementUrlV2(): string;
  public abstract getCdamExclusionList(): string;
  public abstract getDocumentSecureModeCaseTypeExclusions(): string;
  public abstract getRemoteDocumentManagementUrl(): string;
  public abstract getHrsUrl(): string;
  public abstract getRemoteHrsUrl(): string;
  public abstract getAnnotationApiUrl(): string;
  public abstract getPostcodeLookupUrl(): string;
  public abstract getOAuth2ClientId(): string;
  public abstract getPaymentsUrl(): string;
  public abstract getPayBulkScanBaseUrl(): string;
  public abstract getCreateOrUpdateDraftsUrl(ctid: string): string;
  public abstract getViewOrDeleteDraftsUrl(did: string): string;
  public abstract getActivityUrl(): string;
  public abstract getActivityNexPollRequestMs(): number;
  public abstract getActivityRetry(): number;
  public abstract getTimeoutsForCaseRetrieval(): number[];
  public abstract getTimeoutsCaseRetrievalArtificialDelay(): number;
  public abstract getActivityBatchCollectionDelayMs(): number;
  public abstract getActivityMaxRequestPerBatch(): number;
  public abstract getCaseHistoryUrl(caseId: string, eventId: string): string;
  public abstract getPrintServiceUrl(): string;
  public abstract getIcpEnable(): boolean;
  public abstract getIcpJurisdictions(): string[];
  public abstract logMessage(logMessage: string): void;
  public abstract getEnableServiceSpecificMultiFollowups(): string[];

  /**
   * Dummy version replacing deprecated `getRemotePrintServiceUrl()`, to be removed in next major release
   * @deprecated
   * @returns `undefined`
   */
  public getRemotePrintServiceUrl(): string {
    return undefined;
  }

  public abstract getPaginationPageSize(): number;
  public abstract getBannersUrl(): string;
  public abstract getPrdUrl(): string;
  public abstract getCacheTimeOut(): number;
  public abstract getWorkAllocationApiUrl(): string;
  public getUserInfoApiUrl(): string {
    return undefined;
  }

  public getWAServiceConfig(): any {
    return undefined;
  }

  public getAccessManagementBasicViewMock(): AccessManagementBasicViewMockModel {
    return undefined;
  }

  public getAccessManagementRequestReviewMockModel(): AccessManagementRequestReviewMockModel {
    return undefined;
  }

  public getLocationRefApiUrl(): string {
    return undefined;
  }

  public getEnvironment() {
    if (this.getActivityUrl()?.includes('.aat.'))
      return 'aat';
    else if (this.getActivityUrl()?.includes('.preview.'))
      return 'preview';
    else if (this.getActivityUrl()?.includes('.demo.'))
      return 'demo';
    else if (this.getActivityUrl()?.includes('.ithc.'))
      return 'ithc';
    return 'prod';
  }

  public getWASupportedRoleCategories(): string[] {
    return [];
  }

  public getWASupportedRoleTypes(): string[] {
    return [];
  }

  public abstract getRefundsUrl(): string;
  public abstract getNotificationUrl(): string;
  public abstract getPaymentReturnUrl(): string;
  public abstract getCategoriesAndDocumentsUrl(): string;
  public abstract getDocumentDataUrl(): string;
  public getCamRoleAssignmentsApiUrl(): string {
    return undefined;
  }

  public abstract getCaseFlagsRefdataApiUrl(): string;
  public abstract getRDCommonDataApiUrl(): string;
  public abstract getCaseDataStoreApiUrl(): string;
  public abstract getEventsToHide(): string[];
}
