import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { PaletteModule } from '../../projects/ccd-case-ui-toolkit/src/public-api';
import { CaseEditDataService } from '../../projects/ccd-case-ui-toolkit/src/lib/shared/commons/case-edit-data/case-edit-data.service';
import { CaseField } from '../../projects/ccd-case-ui-toolkit/src/lib/shared/domain/definition/case-field.model';
import { SearchService } from '../../projects/ccd-case-ui-toolkit/src/lib/shared/services';
import { CasesService } from '../../projects/ccd-case-ui-toolkit/src/lib/shared/components/case-editor/services/cases.service';
import { LinkedCasesService } from '../../projects/ccd-case-ui-toolkit/src/lib/shared/components/palette/linked-cases/services';
import { JurisdictionService } from '../../projects/ccd-case-ui-toolkit/src/lib/shared/services/jurisdiction/jurisdiction.service';
import { CommonDataService } from '../../projects/ccd-case-ui-toolkit/src/lib/shared/services/common-data-service/common-data-service';
import { linkedWriterCase, linkedWriterReasons } from '../mocks/linked-writer.mock';

const linkedWriterCurrentCase = {
  case_id: '1111222233334444',
  case_fields: { caseNameHmctsInternal: 'Current case' },
  case_type: { id: 'TestCase', name: 'Test case', jurisdiction: { id: 'TEST', description: 'Test service' } },
  state: { name: 'Open', description: 'Open' },
  tabs: [{ id: 'details', fields: [{ id: 'caseLinks', value: [], field_type: { collection_field_type: { id: 'CaseLink' } } }] }]
};

const linkedCasesServiceField = Object.assign(new CaseField(), {
  id: 'linkedCasesServiceConsumer',
  label: 'Linked cases',
  display_context: 'OPTIONAL',
  display_context_parameter: '#ARGUMENT(LinkedCases)',
  field_type: { id: 'ComponentLauncher', type: 'ComponentLauncher' },
  value: null
});

@Component({
  selector: 'toolkit-linked-case-writer',
  imports: [CommonModule, PaletteModule, ReactiveFormsModule],
  providers: [
    LinkedCasesService,
    CaseEditDataService,
    { provide: CommonDataService, useClass: CommonDataService },
    { provide: SearchService, useValue: {} },
    { provide: JurisdictionService, useValue: { getJurisdictions: () => of([]) } },
    { provide: CasesService, useValue: { getCaseViewV2: (reference: string) => reference === linkedWriterCase.case_id
      ? of(linkedWriterCase) : reference === linkedWriterCurrentCase.case_id
        ? of(linkedWriterCurrentCase) : throwError(() => ({ status: 404 })) } }
  ],
  template: `
    <section data-testid="linked-case-writer">
      <ccd-link-cases *ngIf="!unlink && !serviceConsumer" (linkedCasesStateEmitter)="state = $event" />
      <ng-container *ngIf="serviceConsumer">
        <ccd-field-write [caseField]="serviceConsumerField" [formGroup]="serviceConsumerForm" />
        <output data-testid="linked-case-reasons">{{ service.linkCaseReasons | json }}</output>
      </ng-container>
      <output data-testid="linked-case-event">{{ state | json }}</output>
      <ng-container *ngIf="unlink">
        <ccd-unlink-cases #unlinker (linkedCasesStateEmitter)="state = $event" />
        <button type="button" (click)="unlinker.next()">Continue unlink</button>
        <output data-testid="unlink-event">{{ state | json }}</output>
        <output data-testid="unlink-references">{{ service.casesToUnlink | json }}</output>
      </ng-container>
      <output data-testid="linked-case-payload">{{ service.caseFieldValue | json }}</output>
    </section>
  `
})
export class LinkedCaseWriterControlsComponent {
  readonly linkedWriteMode = new URLSearchParams(window.location.search).get('linked-write');
  readonly unlink = this.linkedWriteMode === 'unlink';
  readonly serviceConsumer = this.linkedWriteMode === 'consumer';
  readonly serviceConsumerField = linkedCasesServiceField;
  readonly serviceConsumerForm = new FormGroup({});
  state: unknown = null;
  constructor(public readonly service: LinkedCasesService, caseEditData: CaseEditDataService) {
    service.caseId = '1111222233334444';
    service.caseName = 'Current case';
    service.linkCaseReasons = this.serviceConsumer ? [] : structuredClone(linkedWriterReasons);
    if (this.serviceConsumer) {
      caseEditData.setCaseDetails(linkedWriterCurrentCase as any);
      caseEditData.setCaseEventTriggerName('Link cases');
      caseEditData.setCaseEditForm(new FormGroup({ data: new FormGroup({}) }));
    }
    if (this.unlink) {
      service.linkedCases = [{ caseReference: linkedWriterCase.case_id, caseName: 'Related evidence case', reasons: [],
        createdDateTime: '2025-01-01T00:00:00.000', caseType: 'TestCase', caseTypeDescription: 'Test case', caseStateDescription: 'Open', caseState: 'Open', caseService: 'Test service', unlink: false }];
    }
  }
}
