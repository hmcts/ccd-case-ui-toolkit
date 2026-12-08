import { Component, DebugElement, provideNgReflectAttributes } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MockComponent } from 'ng2-mock-component';
import { LabelSubstitutorDirective, PlaceholderService } from '../../directives';
import { createCaseView } from '../../fixture/case-view.test.fixture';
import { CaseReferencePipe } from '../../pipes';
import { FieldsUtils } from '../../services';
import { text } from '../../test/helpers';
import { MockRpxTranslatePipe } from '../../test/mock-rpx-translate.pipe';
import { LabelFieldComponent } from '../palette';
import { CaseHeaderComponent } from './case-header.component';
import { RpxTranslatePipe, RpxTranslationConfig, RpxTranslationService } from 'rpx-xui-translation';
import { HttpClient, HttpHandler } from '@angular/common/http';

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
  const markdownComponentMock: any = MockComponent({
    selector: 'ccd-markdown',
    inputs: ['content']
  });

  const $HEADING = By.css('h1');
  const $MARKDOWN = By.css('dl>dt ccd-markdown');

  let fixture: ComponentFixture<CaseHeaderComponent>;
  let component: CaseHeaderComponent;
  let de: DebugElement;

  beforeEach(waitForAsync(() => {
    TestBed
      .configureTestingModule({
        imports: [markdownComponentMock],
        declarations: [
          CaseHeaderComponent,
          CaseHeaderWithActionComponent,
          CaseReferencePipe,
          LabelSubstitutorDirective,
          LabelFieldComponent,
          MockRpxTranslatePipe
        ],
        providers: [
          FieldsUtils,
          PlaceholderService,
          CaseReferencePipe,
          RpxTranslatePipe,
          RpxTranslationService,
          RpxTranslationConfig,
          HttpClient,
          HttpHandler,
          provideNgReflectAttributes()
        ]
      }).compileComponents();

    fixture = TestBed.createComponent(CaseHeaderComponent);
    component = fixture.componentInstance;
    component.caseDetails = createCaseView();
    de = fixture.debugElement;

    component.ngOnInit();
    fixture.detectChanges();
  }));

  it('should render', () => {
    expect(component).toBeTruthy();
  });

  it('should render Case details as the heading and the reference separately when title display is empty', () => {
    expect(text(de.query($HEADING))).toBe('Case details');
    expect(text(de.query(By.css('p')))).toBe('Case reference: #1234-5678-9012-3456');
  });

  it('should project the action alongside the heading and keep the case reference below', () => {
    const actionFixture = TestBed.createComponent(CaseHeaderWithActionComponent);
    actionFixture.detectChanges();

    const headingRow = actionFixture.debugElement.query(By.css('.case-header-row'));
    expect(text(headingRow.query($HEADING))).toBe('Case details');
    expect(text(headingRow.query(By.css('a')))).toBe('Print');
    expect(text(actionFixture.debugElement.query(By.css('.case-header-row + p')))).toBe('Case reference: #1234-5678-9012-3456');
  });

  it('should render a header with markdown element when title display is not empty', async() => {
    component.caseDetails.state.title_display = 'Title';
    component.ngOnInit();

    fixture.detectChanges();

    const header = de.query($MARKDOWN);
    expect(header).toBeTruthy();
    expect(header.nativeElement.getAttribute('ng-reflect-content')).toEqual('Title');
    expect(text(de.query($HEADING))).toBe('Case details');
    expect(de.query($HEADING).nativeElement.classList.contains('govuk-visually-hidden')).toBe(true);
  });
});
