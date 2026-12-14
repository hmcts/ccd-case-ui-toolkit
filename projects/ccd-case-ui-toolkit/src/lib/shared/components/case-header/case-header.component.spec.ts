import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { RouterTestingModule } from '@angular/router/testing';
import { RpxTranslatePipe, RpxTranslationService } from 'rpx-xui-translation';
import { of } from 'rxjs';
import { LabelSubstitutorDirective, PlaceholderService } from '../../directives';
import { CaseField } from '../../domain';
import { createCaseView } from '../../fixture/case-view.test.fixture';
import { CaseReferencePipe } from '../../pipes';
import { FieldsUtils } from '../../services';
import { text } from '../../test/helpers';
import { MockRpxTranslatePipe } from '../../test/mock-rpx-translate.pipe';
import { MarkdownComponentModule } from '../palette/markdown';
import { CaseHeaderComponent } from './case-header.component';

@Component({
  template: `
    <ccd-case-header [caseDetails]="caseDetails">
      <a case-header-action href="print">Print</a>
    </ccd-case-header>
  `,
  standalone: false
})
class CaseHeaderWithActionComponent {
  public caseDetails = createCaseView();
}

describe('CaseHeaderComponent', () => {
  const $HEADING = By.css('h1');
  const $PROMINENT_TEXT = By.css('p[class~="govuk-!-font-size-24"][class~="govuk-!-font-weight-bold"]');
  let fixture: ComponentFixture<CaseHeaderComponent>;

  const renderTitle = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
    // Let the title observer process the rendered Markdown outside Angular's zone.
    await new Promise<void>(resolve => setTimeout(resolve, 0));
  };

  beforeEach(waitForAsync(async () => {
    await TestBed.configureTestingModule({
      imports: [CommonModule, MarkdownComponentModule, RouterTestingModule],
      declarations: [CaseHeaderComponent, CaseHeaderWithActionComponent, CaseReferencePipe, LabelSubstitutorDirective, MockRpxTranslatePipe],
      providers: [
        FieldsUtils,
        PlaceholderService,
        { provide: RpxTranslatePipe, useValue: { transform: (label: string) => label } },
        { provide: RpxTranslationService, useValue: { language: 'en', language$: of('en') } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CaseHeaderComponent);
    fixture.componentInstance.caseDetails = createCaseView();
  }));

  it('should render Case details with the formatted reference below it when no title is configured', () => {
    fixture.detectChanges();
    expect(text(fixture.debugElement.query($HEADING))).toBe('Case details');
    const reference = fixture.debugElement.query($PROMINENT_TEXT);
    expect(reference.nativeElement.textContent).toBe('Case reference: #1234-5678-9012-3456');
    expect(text(reference.query(By.css('strong[class~="govuk-!-font-weight-bold"]')))).toBe('#1234-5678-9012-3456');
  });

  it('should render a draft status below Case details for a saved draft', () => {
    const { caseDetails } = fixture.componentInstance;
    caseDetails.case_id = 'DRAFT12345';
    caseDetails.state.title_display = '# Configured case title';

    fixture.detectChanges();

    const de = fixture.debugElement;
    expect(de.queryAll($HEADING).map(text)).toEqual(['Case details']);
    expect(de.queryAll($PROMINENT_TEXT).map(text)).toEqual(['#DRAFT']);
    expect(de.query(By.css('ccd-markdown'))).toBeNull();
  });

  it('should project the print link beside the case reference below the page heading', () => {
    const actionFixture = TestBed.createComponent(CaseHeaderWithActionComponent);
    actionFixture.detectChanges();

    const row = actionFixture.debugElement.query(By.css('h1 + .case-reference-row'));
    const reference = row.query($PROMINENT_TEXT);
    expect(text(reference)).toBe('Case reference: #1234-5678-9012-3456');
    expect(reference.nativeElement.nextElementSibling.textContent.trim()).toBe('Print');
  });

  it('should render the configured title as supporting text under the requested page heading', async () => {
    const { caseDetails } = fixture.componentInstance;
    fixture.componentInstance.heading = 'Print';
    caseDetails.state.title_display = '# ${[CASE_REFERENCE]}\n\n<h2><strong>Example case</strong></h2>\n\n### [Case documents](/documents)';
    caseDetails.metadataFields.push(Object.assign(new CaseField(), {
      id: '[CASE_REFERENCE]',
      value: caseDetails.case_id,
      field_type: { id: 'Text', type: 'Text' }
    }));

    await renderTitle();

    const de = fixture.debugElement;
    const headings = de.queryAll(By.css('h1, h2, h3, h4, h5, h6'));
    expect(headings.map(heading => [heading.name, text(heading)])).toEqual([['h1', 'Print']]);
    expect(de.queryAll($PROMINENT_TEXT).map(text)).toEqual(['1234-5678-9012-3456', 'Example case', 'Case documents']);
    expect(text(de.query(By.css('.markdown p strong')))).toBe('Example case');
    expect(de.query(By.css('.markdown p a')).nativeElement.getAttribute('href')).toBe('/documents');
  });

  it('should keep updated case title text out of the heading structure', async () => {
    const header = fixture.componentInstance;
    header.caseDetails.state.title_display = '# Original title';
    await renderTitle();

    header.caseTitle.label = 'Updated title';
    await renderTitle();

    expect(text(fixture.debugElement.query($PROMINENT_TEXT))).toBe('Updated title');
    expect(fixture.debugElement.queryAll($HEADING).map(text)).toEqual(['Case details']);
  });

  it('should preserve visibility when converting HTML title headings to paragraphs', async () => {
    fixture.componentInstance.caseDetails.state.title_display = [
      '<h2 hidden>Hidden case title</h2>',
      '<h3 aria-hidden="true" role="heading" aria-level="3">Decorative title</h3>',
      '<h4 class="govuk-visually-hidden">Visually hidden title</h4>'
    ].join('\n\n');

    await renderTitle();

    const de = fixture.debugElement;
    const hiddenTitle = de.query(By.css('.markdown p[hidden]'));
    expect(text(hiddenTitle)).toBe('Hidden case title');
    expect(getComputedStyle(hiddenTitle.nativeElement).display).toBe('none');
    expect(text(de.query(By.css('.markdown p[aria-hidden="true"]')))).toBe('Decorative title');
    expect(text(de.query(By.css('.markdown p.govuk-visually-hidden.govuk-body')))).toBe('Visually hidden title');
    expect(de.queryAll(By.css('h1, h2, h3, h4, h5, h6, [role="heading"], [aria-level]')).map(text)).toEqual(['Case details']);
  });
});
