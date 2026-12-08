import { Component, ElementRef, Input, NgZone, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CaseView } from '../../domain/case-view/case-view.model';
import { CaseField } from '../../domain/definition/case-field.model';
import { Draft } from '../../domain/draft.model';

@Component({
  selector: 'ccd-case-header',
  templateUrl: './case-header.html',
  styleUrls: ['./case-header.scss'],
  standalone: false
})

export class CaseHeaderComponent implements OnInit, OnDestroy {

  @Input()
  public caseDetails: CaseView;
  @Input()
  public heading = 'Case details';

  public caseTitle: CaseField;
  public caseFields: CaseField[];
  private titleObserver?: MutationObserver;

  constructor(private readonly ngZone: NgZone) {}

  @ViewChild('caseTitleContent')
  public set caseTitleContent(content: ElementRef<HTMLElement> | undefined) {
    this.titleObserver?.disconnect();
    if (!content || typeof MutationObserver === 'undefined') {
      return;
    }

    const element = content.nativeElement;
    this.ngZone.runOutsideAngular(() => {
      this.titleObserver = new MutationObserver(() => this.renderTitleParagraphs(element));
      this.titleObserver.observe(element, { childList: true, subtree: true });
      this.renderTitleParagraphs(element);
    });
  }

  public ngOnInit(): void {
    const titleDisplay = this.caseDetails.state?.title_display;
    if (!this.isDraft() && titleDisplay?.trim()) {
      this.caseTitle = new CaseField();
      this.caseTitle.label = titleDisplay;
      this.caseFields = this.getCaseFields();
    }
  }

  public ngOnDestroy(): void {
    this.titleObserver?.disconnect();
  }

  public isDraft(): boolean {
    return Draft.isDraft(this.caseDetails.case_id);
  }

  private renderTitleParagraphs(element: HTMLElement): void {
    for (const heading of Array.from(element.querySelectorAll('h1, h2, h3, h4, h5, h6'))) {
      const paragraph = heading.ownerDocument.createElement('p');
      paragraph.classList.add('govuk-body', ...Array.from(heading.classList));
      for (const attribute of ['hidden', 'aria-hidden']) {
        const value = heading.getAttribute(attribute);
        if (value !== null) {
          paragraph.setAttribute(attribute, value);
        }
      }
      paragraph.append(...Array.from(heading.childNodes));
      heading.replaceWith(paragraph);
    }

    for (const paragraph of Array.from(element.querySelectorAll('p'))) {
      paragraph.classList.add('govuk-!-font-size-24', 'govuk-!-font-weight-bold');
    }
  }

  private getCaseFields(): CaseField[] {
    const caseDataFields = this.caseDetails.tabs.reduce((acc, tab) => {
      return acc.concat(tab.fields);
    }, []);

    return caseDataFields.concat(this.caseDetails.metadataFields ?? []);
  }
}
