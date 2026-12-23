import { Component, ElementRef, Input, OnChanges, OnDestroy, SimpleChanges, ViewChild } from '@angular/core';

import { HttpError } from '../../../domain';

const FOCUSABLE = 'input:not([type="hidden"]), select, textarea, button, a[href], [tabindex]';

@Component({
  selector: 'ccd-case-edit-generic-errors',
  templateUrl: 'case-edit-generic-errors.component.html',
  styleUrls: ['../case-edit.scss'],
  providers: [],
  standalone: false
})
export class CaseEditGenericErrorsComponent implements OnChanges, OnDestroy {
  @Input() public error: HttpError;

  @ViewChild('errorSummary') private readonly errorSummary: ElementRef<HTMLElement> | undefined;
  private focusTimer: ReturnType<typeof setTimeout> | undefined;

  /**
   * A server-side error arrives after submit() has finished, so focus moves to the summary once it has rendered
   * (GOV.UK error summary pattern) and screen-reader users hear the errors straight away.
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
   * The element for a CCD field error id. Top-level fields use the id as is; fields inside complex types and
   * collections are rendered with "_" where CCD's error path uses ".".
   */
  public fieldElement(fieldId: string): HTMLElement | null {
    if (!fieldId) {
      return null;
    }
    return document.getElementById(fieldId) ?? document.getElementById(fieldId.replace(/\./g, '_'));
  }

  /**
   * The app sets <base href="/">, so a bare "#field" link would navigate away from the page: move focus in script.
   * A wrapper that cannot take focus (e.g. a date field's form group) passes it to its first control.
   */
  public focusField(event: Event, fieldId: string): void {
    const target = this.fieldElement(fieldId);
    if (!target) {
      return;
    }
    event.preventDefault();
    const control = target.matches(FOCUSABLE) ? target : target.querySelector<HTMLElement>(FOCUSABLE) ?? target;
    control.scrollIntoView?.({ block: 'center' });
    control.focus();
  }
}
