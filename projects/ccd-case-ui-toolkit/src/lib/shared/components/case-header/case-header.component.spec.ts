import { DebugElement, provideNgReflectAttributes } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MockComponent } from 'ng2-mock-component';
import { LabelSubstitutorDirective, PlaceholderService } from '../../directives';
import { createCaseView } from '../../fixture/case-view.test.fixture';
import { CaseReferencePipe, CcdSkipRpxTranslatePipe } from '../../pipes';
import { FieldsUtils } from '../../services';
import { text } from '../../test/helpers';
import { LabelFieldComponent } from '../palette';
import { CaseHeaderComponent } from './case-header.component';
import { RpxTranslatePipe, RpxTranslationConfig, RpxTranslationService } from 'rpx-xui-translation';
import { HttpClient, HttpHandler } from '@angular/common/http';

describe('CaseHeaderComponent', () => {
  const markdownComponentMock: any = MockComponent({
    selector: 'ccd-markdown',
    inputs: ['content']
  });

  const $HEADING = By.css('.heading-h1');
  const $MARKDOWN = By.css('dl>dt ccd-markdown');
  const CASE_DETAILS = createCaseView();

  let fixture: ComponentFixture<CaseHeaderComponent>;
  let component: CaseHeaderComponent;
  let de: DebugElement;

  beforeEach(waitForAsync(() => {
    TestBed
      .configureTestingModule({
        imports: [markdownComponentMock, CcdSkipRpxTranslatePipe],
        declarations: [
          CaseHeaderComponent,
          CaseReferencePipe,
          LabelSubstitutorDirective,
          LabelFieldComponent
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
    component.caseDetails = CASE_DETAILS;
    de = fixture.debugElement;

    component.ngOnInit();
    fixture.detectChanges();
  }));

  it('should render', () => {
    expect(component).toBeTruthy();
  });

  it('should render a header with case reference when title display is empty', () => {
    const header = de.query($HEADING);
    expect(header).toBeTruthy();
    expect(text(header)).toEqual('#1234-5678-9012-3456');
  });

  it('should render a header with markdown element when title display is not empty', async() => {
    component.caseDetails.state.title_display = 'Title';
    component.ngOnInit();

    fixture.detectChanges();

    const header = de.query($MARKDOWN);
    expect(header).toBeTruthy();
    expect(header.nativeElement.getAttribute('ng-reflect-content')).toEqual('Title');
  });
});
