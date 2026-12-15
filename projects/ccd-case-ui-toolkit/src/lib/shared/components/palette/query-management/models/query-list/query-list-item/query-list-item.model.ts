import { QueryCreateContext } from '../..';
import { QueryItemResponseStatus } from '../../../enums/query-item-response-status.enum';
import { CaseMessage, QueryMessageDocument } from '../../case-queries-collection.model';

export class QueryListItem implements CaseMessage {
  public id: string;
  public subject?: string;
  public name: string;
  public body: string;
  public attachments?: QueryMessageDocument[] = [];
  public isHearingRelated: string;
  public hearingDate?: string;
  public createdOn: Date;
  public createdBy: string;
  public parentId?: string;
  public isClosed?: string;
  public messageType?: string;
  public isHmctsStaff?: string;
  public children: QueryListItem[] = [];

  public messageIndexInParent?: number | null = null;

  public get lastSubmittedMessage(): QueryListItem {
    const getLastSubmittedMessage = (item: QueryListItem): QueryListItem => {
      let lastSubmittedMessage: QueryListItem = item;
      if (item.children && item.children.length > 1) {
        for (const child of item.children) {
          const childLastSubmittedMessage = getLastSubmittedMessage(child);
          if (childLastSubmittedMessage.createdOn > lastSubmittedMessage.createdOn) {
            lastSubmittedMessage = childLastSubmittedMessage;
          }
        }
      }
      return lastSubmittedMessage;
    };

    return getLastSubmittedMessage(this);
  }

  public get lastSubmittedBy(): string {
    const childrenCount = this.children.length;
    if (childrenCount === 0) {
      return this.lastSubmittedMessage.name;
    }

    return this.children[childrenCount - 1].name;
  }

  public get isLastSubmittedByHmctsStaff(): boolean {
    const childrenCount = this.children.length;
    const lastSubmittedBy = childrenCount === 0 ? this : this.children[childrenCount - 1];
    return QueryListItem.isHmctsStaffUser(lastSubmittedBy);
  }

  public static isHmctsStaffUser(message: QueryListItem): boolean {
    if (message.isHmctsStaff?.trim()) {
      return message.isHmctsStaff.trim().toLowerCase() === 'yes';
    }

    if (message.messageType) {
      return message.messageType === QueryCreateContext.RESPOND;
    }

    return typeof message.messageIndexInParent === 'number' && message.messageIndexInParent % 2 === 0;
  }

  public get isRaisedByHmctsStaff(): boolean {
    return this.isHmctsStaff?.trim().toLowerCase() === 'yes';
  }

  public canReplyToStaffQuery(isStaff: boolean): boolean {
    const requiredStatus = isStaff ? QueryItemResponseStatus.RESPONDED : QueryItemResponseStatus.AWAITING;
    return this.responseStatus === requiredStatus;
  }

  public get responseStatusLabel(): string {
    const status = this.responseStatus;
    return this.isRaisedByHmctsStaff && status === QueryItemResponseStatus.RESPONDED
      ? 'Respond'
      : status;
  }

  public isResponseToStaffQuery(child: QueryListItem): boolean {
    const staffFlag = child.isHmctsStaff?.trim().toLowerCase();
    if (staffFlag) {
      return staffFlag === 'no';
    }

    // Older replies may lack the author flag. The professional takes the first turn.
    const index = this.children.indexOf(child);
    return index >= 0 && index % 2 === 0;
  }

  public get lastSubmittedDate(): Date {
    if (this.isRaisedByHmctsStaff) {
      const lastSubmission = [...this.children].reverse().find((child) =>
        !this.isResponseToStaffQuery(child)
      );
      return new Date((lastSubmission ?? this).createdOn);
    }

    const childrenCount = this.children.length;
    const lastChild = this.children[childrenCount - 1];

    // 1. Check for legacy: <= 1 child with no messageType
    const allChildrenLackMessageType = this.children.every(
      (child) => !child.messageType
    );
    if (childrenCount <= 1 && allChildrenLackMessageType) {
      return new Date(this.lastSubmittedMessage.createdOn);
    }

    // 2. Check if any RESPOND exists
    const hasRespond = this.children.some(
      (child) => child.messageType === QueryCreateContext.RESPOND
    );

    // 3. Check if all children are FOLLOWUPs and none are RESPONDs
    const onlyFollowUps = this.children.every(
      (child) => child.messageType === QueryCreateContext.FOLLOWUP
    );

    if (onlyFollowUps && !hasRespond) {
      return new Date(lastChild.createdOn);
    }

    // 4. If RESPOND exists, get latest FOLLOWUP
    // If no RESPOND, but there is at least one FOLLOWUP, return the last FOLLOWUP
    const lastFollowUp = [...this.children]
      .reverse()
      .find((child) => child.messageType === QueryCreateContext.FOLLOWUP);

    if (lastFollowUp) {
      return new Date(lastFollowUp.createdOn);
    }

    // 5. Legacy fallback: no messageType at all
    if (allChildrenLackMessageType) {
      const index = childrenCount % 2 === 0 ? childrenCount - 1 : childrenCount - 2;
      return new Date(this.children[index]?.createdOn);
    }

    // 6. Final fallback: return last child's date
    return new Date(this.lastSubmittedMessage.createdOn);
  }

  public get lastResponseBy(): string {
    return this.children?.length > 0 ? this.lastSubmittedMessage.name : '';
  }

  public get lastResponseDate(): Date | null {
    if (this.isRaisedByHmctsStaff) {
      const lastResponse = [...this.children].reverse().find((child) =>
        this.isResponseToStaffQuery(child)
      );
      return lastResponse ? new Date(lastResponse.createdOn) : null;
    }

    const childrenCount = this.children.length;
    if (childrenCount === 0) {
      return null;
    }

    const lastChild = this.children[childrenCount - 1];

    if (
      lastChild?.messageType === QueryCreateContext.FOLLOWUP &&
    !this.children.some((child) => child.messageType === QueryCreateContext.RESPOND)
    ) {
      return null;
    }

    let index: number;
    if (childrenCount === 1) {
      index = 0;
    } else {
      index = childrenCount % 2 === 1 ? childrenCount - 1 : childrenCount - 2;
    }

    return new Date(this.children[index].createdOn);
  }

  public get responseStatus(): QueryItemResponseStatus {
    const isThreadClosed = (item: QueryListItem): boolean => {
      if (item.isClosed === 'Yes') {
        return true;
      }
      return item.children?.some((child) => isThreadClosed(child)) || false;
    };

    if (isThreadClosed(this)) {
      return QueryItemResponseStatus.CLOSED;
    }

    const lastChild = this.children?.at(-1);
    if (this.isRaisedByHmctsStaff) {
      return lastChild && this.isResponseToStaffQuery(lastChild)
        ? QueryItemResponseStatus.RESPONDED
        : QueryItemResponseStatus.AWAITING;
    }

    const lastMessageType = lastChild?.messageType;
    if (lastMessageType === QueryCreateContext.RESPOND) {
      return QueryItemResponseStatus.RESPONDED;
    } else if (lastMessageType && lastMessageType === QueryCreateContext.FOLLOWUP) {
      return QueryItemResponseStatus.AWAITING;
    }

    if (this.messageIndexInParent !== null) {
      return this.messageIndexInParent % 2 === 0
        ? QueryItemResponseStatus.RESPONDED
        : QueryItemResponseStatus.AWAITING;
    }

    // Parent logic (children count)
    if (this.children && this.children.length > 0) {
      return this.children.length % 2 === 1
        ? QueryItemResponseStatus.RESPONDED
        : QueryItemResponseStatus.AWAITING;
    }

    // No children — still awaiting
    return QueryItemResponseStatus.AWAITING;
  }
}
