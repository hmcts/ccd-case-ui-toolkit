import { Component, Input } from '@angular/core';
import { PVP_DISPLAY_TEXT, isPvpFlag } from '../../utils/case-flag-priority.utils';
import { FlagDetail, FlagsWithFormGroupPath } from '../../domain';
import { CaseFlagStatus } from '../../enums';

// Support flag codes and their descriptions
// Reasonable Adjustments	- RA
// Special Measures	- SM
// Welsh Translation - CF0014
// Language Interpretation - PF0015
const SUPPORT_FLAG_CODE = /^(?:(?:RA|SM)\d{4}|CF0014|PF0015)$/;
const SUPPORT_FLAG_CATEGORIES = new Set(['Reasonable adjustment', 'Special measure']);

@Component({
  selector: 'ccd-case-flag-table',
  templateUrl: './case-flag-table.component.html',
  styleUrls: ['./case-flag-table.component.scss'],
  standalone: false
})
export class CaseFlagTableComponent {
  @Input() public tableCaption: string;
  @Input() public flagData: FlagsWithFormGroupPath;
  @Input() public firstColumnHeader: string;
  @Input() public caseFlagsExternalUser = false;
  @Input() public showAllSupportFlagReasons = false;
  public readonly pvpDisplayText = PVP_DISPLAY_TEXT;

  public get caseFlagStatus(): typeof CaseFlagStatus {
    return CaseFlagStatus;
  }

  public isPvpFlag(flagDetail: FlagDetail): boolean {
    return isPvpFlag(flagDetail);
  }

  public isActivePvpFlag(flagDetail: FlagDetail): boolean {
    return isPvpFlag(flagDetail) && flagDetail?.status === CaseFlagStatus.ACTIVE;
  }

  public showStatusReason(flagDetail: FlagDetail): boolean {
    const { status, flagCode, path, flagUpdateComment, flagUpdateComment_cy } = flagDetail;
    const showsExistingReason = status === CaseFlagStatus.NOT_APPROVED || status === CaseFlagStatus.INACTIVE;
    if (showsExistingReason && flagUpdateComment) {
      return true;
    }

    return this.showAllSupportFlagReasons && !this.caseFlagsExternalUser &&
      (showsExistingReason || status === CaseFlagStatus.ACTIVE || status === CaseFlagStatus.REQUESTED) &&
      !!(flagUpdateComment || flagUpdateComment_cy) &&
      (SUPPORT_FLAG_CODE.test(flagCode) || (flagCode === 'OT0001' &&
        (SUPPORT_FLAG_CATEGORIES.has(path?.[0]?.value) || SUPPORT_FLAG_CATEGORIES.has(path?.[1]?.value))));
  }
}
