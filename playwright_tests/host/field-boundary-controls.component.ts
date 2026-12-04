import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { PaletteModule } from '../../projects/ccd-case-ui-toolkit/src/public-api';
import { buildUnavailableDateFields, fieldBoundaryFields } from '../mocks/field-boundary.mock';

@Component({
  selector: 'toolkit-field-boundary-controls',
  imports: [CommonModule, PaletteModule],
  template: `
    <div *ngFor="let field of fields" [attr.data-testid]="field.id">
      <ccd-field-read [caseField]="field" [topLevelFormGroup]="formGroup.controls.data" />
    </div>
  `
})
export class FieldBoundaryControlsComponent {
  readonly unavailableDates = new URLSearchParams(window.location.search).has('unavailable-dates');
  readonly fields = this.unavailableDates ? buildUnavailableDateFields() : fieldBoundaryFields;
  readonly formGroup = new FormGroup({
    data: new FormControl(Object.fromEntries(this.fields.map((field) => [field.id, field.value])))
  });
}
