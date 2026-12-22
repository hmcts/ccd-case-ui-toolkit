/* istanbul ignore file */

// Import through the secondary entry point so ng-packagr uses the same runtime token in both bundles.
export { AbstractAppConfig } from '@hmcts/ccd-case-ui-toolkit/core';
export type {
  AccessManagementBasicViewMockModel,
  AccessManagementRequestReviewMockModel
} from '@hmcts/ccd-case-ui-toolkit/core';

export class CaseEditorConfig {
  public api_url: string;
  public case_data_url: string;
  public document_management_url: string;
  public document_management_url_v2: string;
  public hrs_url: string;
  public document_management_secure_enabled: boolean;
  public documentSecureModeCaseTypeExclusions: string;
  public mc_cdam_exclusion_list: string;
  public login_url: string;
  public oauth2_client_id: string;
  public postcode_lookup_url: string;
  public remote_document_management_url: string;
  public remote_hrs_url: string;
  public annotation_api_url: string;
  public payments_url: string;
  public pay_bulk_scan_url: string;
  public activity_batch_collection_delay_ms: number;
  public activity_next_poll_request_ms: number;
  public activity_retry: number;
  public timeouts_case_retrieval: number[];
  public timeouts_case_retrieval_artificial_delay: number;
  public activity_url: string;
  public activity_max_request_per_batch: number;
  public print_service_url: string;

  /**
   * remote_print_service_url marked as optional since deprecation, ahead of removal in next major release
   * @deprecated
   */
  public remote_print_service_url?: string;
  public pagination_page_size: number;
  public prd_url: string;
  public cache_time_out: number;
  public work_allocation_api_url: string;
  public user_info_api_url: string;
  public wa_service_config?: any;
  public access_management_basic_view_mock?: {
    active?: boolean,
    basicFields?: {
      caseNameHmctsInternal?: string,
      caseManagementLocation?: {
        baseLocation?: number
      }
    },
    accessProcess?: string
  };

  public access_management_request_review_mock?: {
    active?: boolean;
    details?: {
      caseName: string;
      caseReference: string;
      dateSubmitted: string;
      requestFrom: string;
      reasonForCaseAccess: string;
    };
    accessProcess?: string;
  };

  public location_ref_api_url?: string;
  public cam_role_assignments_api_url?: string;
  public refunds_url: string;
  public notification_url: string;
  public payment_return_url: string;
  public categories_and_documents_url: string;
  public document_data_url: string;
  public case_flags_refdata_api_url: string;
  public rd_common_data_api_url: string;
  public case_data_store_api_url: string;
  public icp_enabled: boolean;
  public icp_jurisdictions: string[];
  public events_to_hide: string[];
  public enable_service_specific_multi_followups: string[];
  public wa_supported_role_categories: string[];
  public wa_supported_role_types: string[];
}
