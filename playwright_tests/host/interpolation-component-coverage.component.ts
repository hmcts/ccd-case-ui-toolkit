import { CommonModule } from '@angular/common';
import { Component, Inject, InjectionToken } from '@angular/core';
import { RpxTranslationService } from 'rpx-xui-translation';
import { of } from 'rxjs';
import { CaseEditorModule, CaseNotifier, PaletteModule } from '../../projects/ccd-case-ui-toolkit/src';
import { CaseEditComponent } from '../../projects/ccd-case-ui-toolkit/src';
import { CaseHistoryModule } from '../../projects/ccd-case-ui-toolkit/src/lib/shared/components/case-history';
import { CaseHistoryService } from '../../projects/ccd-case-ui-toolkit/src/lib/shared/components/case-history/services';
import { PaletteContext } from '../../projects/ccd-case-ui-toolkit/src';
import { SearchResultModule } from '../../projects/ccd-case-ui-toolkit/src';
import { CaseReferencePipe } from '../../projects/ccd-case-ui-toolkit/src';
import {
  buildInterpolationComponentCoverageFixture,
  InterpolationComponentCoverageFixture
} from '../mocks/interpolation-component-coverage.mock';

export const INTERPOLATION_COMPONENT_COVERAGE_FIXTURE = new InjectionToken<InterpolationComponentCoverageFixture>(
  'INTERPOLATION_COMPONENT_COVERAGE_FIXTURE'
);

@Component({
  selector: 'toolkit-interpolation-component-coverage',
  imports: [CommonModule, CaseEditorModule, CaseHistoryModule, PaletteModule, SearchResultModule],
  providers: [
    CaseReferencePipe,
    {
      provide: INTERPOLATION_COMPONENT_COVERAGE_FIXTURE,
      useFactory: buildInterpolationComponentCoverageFixture
    },
    {
      provide: CaseHistoryService,
      useFactory: (fixture: InterpolationComponentCoverageFixture) => ({
        get: () => of(fixture.caseHistory)
      }),
      deps: [INTERPOLATION_COMPONENT_COVERAGE_FIXTURE]
    },
    {
      provide: CaseNotifier,
      useFactory: (fixture: InterpolationComponentCoverageFixture) => ({
        caseView: of(fixture.caseView)
      }),
      deps: [INTERPOLATION_COMPONENT_COVERAGE_FIXTURE]
    },
    {
      provide: CaseEditComponent,
      useFactory: (fixture: InterpolationComponentCoverageFixture) => fixture.caseEdit,
      deps: [INTERPOLATION_COMPONENT_COVERAGE_FIXTURE]
    }
  ],
  template: `
    <main data-testid="interpolation-component-coverage">
      <ng-container [ngSwitch]="component">
        <section *ngSwitchCase="'case-edit-form'" data-testid="usage-case-edit-form">
          <ccd-case-edit-form
            [fields]="fixture.formFields"
            [caseFields]="fixture.contextFields"
            [formGroup]="fixture.form">
          </ccd-case-edit-form>
        </section>

        <section *ngSwitchCase="'case-edit-submit'" data-testid="usage-case-edit-submit">
          <ccd-case-edit-submit></ccd-case-edit-submit>
        </section>

        <section *ngSwitchCase="'case-history'" data-testid="usage-case-history">
          <ccd-case-history [event]="'interpolation-event'"></ccd-case-history>
        </section>

        <section *ngSwitchCase="'label-field'" data-testid="usage-label-field">
          <ccd-label-field
            [caseField]="fixture.label"
            [caseFields]="fixture.contextFields"
            [formGroup]="fixture.form"
            [labelCanBeTranslated]="true">
          </ccd-label-field>
        </section>

        <section *ngSwitchCase="'write-complex'" data-testid="usage-write-complex">
          <ccd-write-complex-type-field
            [caseField]="fixture.complex"
            [caseFields]="fixture.contextFields"
            [formGroup]="fixture.form">
          </ccd-write-complex-type-field>
        </section>

        <section *ngSwitchCase="'read-complex-table'" data-testid="usage-read-complex-table">
          <ccd-field-read
            [caseField]="fixture.complex"
            [caseFields]="fixture.contextFields"
            [formGroup]="fixture.form"
            [topLevelFormGroup]="fixture.form"
            [withLabel]="true">
          </ccd-field-read>
        </section>

        <section *ngSwitchCase="'read-complex-raw'" data-testid="usage-read-complex-raw">
          <ccd-read-complex-field-raw
            [caseField]="fixture.complex"
            [caseFields]="fixture.contextFields"
            [formGroup]="fixture.form"
            [topLevelFormGroup]="fixture.form"
            [context]="checkYourAnswerContext">
          </ccd-read-complex-field-raw>
        </section>

        <section *ngSwitchCase="'search-result'" data-testid="usage-search-result">
          <ccd-search-result
            [resultView]="fixture.searchResult"
            [paginationMetadata]="{ totalResultsCount: 2, totalPagesCount: 1 }"
            [page]="1"
            [caseLinkUrlTemplate]="'/cases/jurisdiction_id/caseType_id/case_id'"
            [jurisdiction]="fixture.jurisdiction"
            [caseType]="fixture.caseType"
            [consumerSortingEnabled]="consumerSortingEnabled">
          </ccd-search-result>
        </section>
      </ng-container>
    </main>
  `
})
export class InterpolationComponentCoverageComponent {
  public readonly queryParams = new URLSearchParams(window.location.search);
  public readonly component = this.queryParams.get('component');
  public readonly consumerSortingEnabled = this.queryParams.get('sorting') === 'consumer';
  public readonly checkYourAnswerContext = PaletteContext.CHECK_YOUR_ANSWER;

  constructor(
    rpxTranslationService: RpxTranslationService,
    @Inject(INTERPOLATION_COMPONENT_COVERAGE_FIXTURE) public readonly fixture: InterpolationComponentCoverageFixture
  ) {
    if (this.queryParams.get('language') === 'cy') {
      rpxTranslationService.language = 'cy';
    }
  }
}
