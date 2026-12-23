/**
 * Cloned from rpx-xui-webapp src/app/components/error-message/error-message.component.ts
 */
import { Component, ElementRef, Input, OnChanges, OnDestroy, SimpleChanges, ViewChild } from '@angular/core';

import { ErrorMessage } from '../../domain';

@Component({
  selector: 'exui-error-message',
  templateUrl: './error-message.component.html',
  standalone: false
})
export class ErrorMessageComponent implements OnChanges, OnDestroy {
  @Input() public error: ErrorMessage;

  @ViewChild('errorSummary') private readonly errorSummary: ElementRef<HTMLElement> | undefined;
  private focusTimer: ReturnType<typeof setTimeout> | undefined;

  /**
   * Each submission sets a new error object, so focus moves to the summary on every invalid submit
   * (GOV.UK error summary pattern), once the summary has rendered.
   */
  public ngOnChanges(changes: SimpleChanges): void {
    if (changes.error && this.error) {
      clearTimeout(this.focusTimer);
      this.focusTimer = setTimeout(() => {
        this.focusTimer = undefined;
        this.errorSummary?.nativeElement.focus();
      });
    }
  }

  public ngOnDestroy(): void {
    clearTimeout(this.focusTimer);
  }

  /**
   * The app sets <base href="/">, so a bare "#field" link would navigate away from the page.
   * Move focus to the invalid field in script instead.
   */
  public focusField(event: Event): void {
    const fieldId = this.error?.fieldId;
    const field = fieldId ? document.getElementById(fieldId) : null;
    if (!field) {
      return;
    }
    event.preventDefault();
    field.scrollIntoView({ block: 'center' });
    field.focus();
  }
}
