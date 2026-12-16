import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { PaletteModule } from '../../projects/ccd-case-ui-toolkit/src/public-api';
import { AppMockConfig } from '../../projects/ccd-case-ui-toolkit/src/lib/app-config.mock';
import { CaseFlagRefdataService, HttpService } from '../../projects/ccd-case-ui-toolkit/src/lib/shared/services';
import { CaseFlagDisplayContextParameter, CaseFlagFormFields } from '../../projects/ccd-case-ui-toolkit/src/lib/shared/components/palette/case-flag/enums';
import type { CaseFlagState, FlagDetailDisplay } from '../../projects/ccd-case-ui-toolkit/src/lib/shared/components/palette/case-flag/domain';
import { flagWriterSelection, flagWriterTypes } from '../mocks/flag-writer.mock';

@Component({
  selector: 'toolkit-flag-writer',
  imports: [CommonModule, PaletteModule],
  providers: [{
    provide: CaseFlagRefdataService,
    useFactory: () => {
      const params = new URLSearchParams(window.location.search);
      if (params.has('flag-service-lookup')) {
        return new CaseFlagRefdataService(inject(HttpService), Object.assign(new AppMockConfig(), {
          getLocationRefApiUrl: () => '/refdata/location',
          getCaseFlagsRefdataApiUrl: () => '/refdata/commondata/caseflags/service-id/:sid'
        }));
      }
      return {
        getCaseFlagsRefdata: () => params.has('flags-unavailable')
          ? throwError(() => new Error('Flag reference data unavailable')) : of(structuredClone(flagWriterTypes))
      };
    }
  }],
  template: `
    <section data-testid="flag-writer">
      <ng-container *ngIf="create">
        <ccd-select-flag-type #selector [formGroup]="form" [hmctsServiceId]="serviceLookup ? null : 'TEST'" caseTypeId="TestCase"
          [isDisplayContextParameterExternal]="external" [isDisplayContextParameter2Point1Enabled]="true"
          (caseFlagStateEmitter)="receive($event)" />
        <button type="button" *ngIf="!selector.refdataError" (click)="selector.next()">Continue flag selection</button>
      </ng-container>
      <ng-container *ngIf="translation">
        <ccd-update-flag-add-translation-form #translationForm [formGroup]="form"
          (caseFlagStateEmitter)="receive($event)" />
        <button type="button" (click)="translationForm.onNext()">Validate flag translation</button>
        <ccd-case-flag-summary-list *ngIf="translationReview as flag"
          [flagForSummaryDisplay]="flag" [displayContextParameter]="context" />
      </ng-container>
      <ng-container *ngIf="!create && !translation">
        <ccd-update-flag #editor [formGroup]="form" [displayContextParameter]="context"
          (caseFlagStateEmitter)="receive($event)" />
        <button type="button" (click)="editor.next()">Validate flag update</button>
      </ng-container>
      <output data-testid="flag-writer-value">{{ form.value | json }}</output>
      <output data-testid="flag-writer-event">{{ state | json }}</output>
    </section>
  `
})
export class FlagWriterControlsComponent {
  readonly serviceLookup = new URLSearchParams(window.location.search).has('flag-service-lookup');
  readonly create = new URLSearchParams(window.location.search).get('flags-write') === 'create';
  readonly translation = new URLSearchParams(window.location.search).get('flags-write') === 'translation';
  readonly caseLevelFlag = new URLSearchParams(window.location.search).has('case-level-flag');
  readonly external = new URLSearchParams(window.location.search).has('external-user');
  readonly context = this.external ? CaseFlagDisplayContextParameter.UPDATE_EXTERNAL : CaseFlagDisplayContextParameter.UPDATE_2_POINT_1;
  readonly selectedFlag = structuredClone(flagWriterSelection);
  readonly form: FormGroup = new FormGroup({ selectedManageCaseLocation: new FormControl(this.selectedFlag) });

  constructor() {
    if (this.translation) {
      this.form.addControl(CaseFlagFormFields.UPDATE_COMMENT, new FormControl(this.selectedFlag.flagDetailDisplay.flagDetail.flagUpdateComment));
    }
    if (this.caseLevelFlag) {
      this.selectedFlag.flagDetailDisplay.partyName = '';
    }
    if (new URLSearchParams(window.location.search).has('other-flag')) {
      this.selectedFlag.flagDetailDisplay.flagDetail.flagCode = 'OT0001';
    }
  }

  state: CaseFlagState = null;
  translationReview: FlagDetailDisplay = null;
  receive(state: CaseFlagState): void {
    // Reference-data errors can be emitted during the child's initial lifecycle.
    queueMicrotask(() => {
      this.state = state;
      if (this.translation && state.errorMessages.length === 0) {
        const flag = this.selectedFlag.flagDetailDisplay;
        this.translationReview = {
          ...flag,
          flagsCaseFieldId: this.caseLevelFlag ? 'caseFlags' : 'partyFlags',
          flagDetail: { ...flag.flagDetail, ...this.form.getRawValue() }
        };
      }
    });
  }
}
