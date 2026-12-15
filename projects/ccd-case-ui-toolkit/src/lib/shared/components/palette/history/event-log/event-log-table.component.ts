import { formatDate } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output, ChangeDetectionStrategy } from '@angular/core';
import { CaseViewEvent } from '../../../../domain';
import { SessionStorageService } from '../../../../services';
import { CurrentUserService } from '../../../../services/session/current-user.service';

@Component({
  selector: 'ccd-event-log-table',
  templateUrl: './event-log-table.component.html',
  styleUrls: ['./event-log-table.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class EventLogTableComponent implements OnInit {
  @Input()
  public events: CaseViewEvent[];

  @Input()
  public selected: CaseViewEvent;

  @Output()
  public onSelect = new EventEmitter<CaseViewEvent>();

  @Output()
  public onCaseHistory = new EventEmitter<string>();

  public isPartOfCaseTimeline = false;

  public isUserExternal: boolean;

  constructor(
    private readonly sessionStorage: SessionStorageService
  ){}

  public ngOnInit(): void {
    this.isPartOfCaseTimeline = this.onCaseHistory.observers.length > 0;
    const userDetails = CurrentUserService.readUserInfo(this.sessionStorage);
    const roles = userDetails?.roles || [];
    this.isUserExternal = roles.includes('pui-case-manager');
  }

  public select(event: CaseViewEvent): void {
    this.selected = event;
    this.onSelect.emit(event);
  }

  public significantItemExist(event: CaseViewEvent): boolean {
    return (event.significant_item &&
        event.significant_item.type === 'DOCUMENT' &&
        event.significant_item.url !== undefined &&
        event.significant_item.description !== undefined);
  }

  public getSignificantItemUrl(event: CaseViewEvent): string {
    if (event.significant_item) {
      return event.significant_item.url;
    }
  }

  public getSignificantItemDesc(event: CaseViewEvent): string {
    if (event.significant_item) {
      return event.significant_item.description;
    }
  }

  public caseHistoryClicked(eventId: string) {
    this.onCaseHistory.emit(eventId);
  }

  public getAriaLabelforColumn(event: CaseViewEvent): string {
    if (this.selected !== event) {
      return `date ${formatDate(event.timestamp, 'dd MMM yyyy hh:mm:ss a', 'en-GB')},
        press enter key for event ${event.event_name} details`;
    } else {
      return '';
    }
  }

  public getAriaLabelforRow(event: CaseViewEvent): string {
    return `you are on event ${event.event_name} row, press tab key to navigate to columns`;
  }

  public getAriaLabelforLink(event: CaseViewEvent, isExternalUser: boolean): string {
    if (isExternalUser) {
      return `${event.event_name}`;
    }
    return `press enter key to open event ${event.event_name} link in separate window`;
  }
}
