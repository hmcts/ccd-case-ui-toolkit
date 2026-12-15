import { Component, Input } from '@angular/core';

import { HttpError } from '../../../domain';

@Component({
  selector: 'ccd-case-edit-generic-errors',
  templateUrl: 'case-edit-generic-errors.component.html',
  styleUrls: ['../case-edit.scss'],
  providers: [],
  standalone: false
})
export class CaseEditGenericErrorsComponent {
  @Input() public error: HttpError;

  public readonly characterLimitPhrase = 'In ‘%FIELD%’, you have entered more than the maximum number of characters (%LIMIT%)';

  public getCharacterLimitError(message: string): RegExpMatchArray | null {
    return typeof message === 'string'
      ? message.match(/^In ‘([^\r\n]+)’, you have entered more than the maximum number of characters \((\d+)\)$/)
      : null;
  }

  public formatCharacterLimitError(phrase: string, match: RegExpMatchArray): string {
    return phrase.replace(/%FIELD%|%LIMIT%/g, (placeholder) => placeholder === '%FIELD%' ? match[1] : match[2]);
  }
}
