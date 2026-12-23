import { Component, OnInit } from '@angular/core';
import { FormControl } from '@angular/forms';
import { AbstractFieldWriteComponent } from '../base-field/abstract-field-write.component';

@Component({
  selector: 'ccd-write-date-field',
  templateUrl: './write-date-field.html',
  standalone: false
})
export class WriteDateFieldComponent extends AbstractFieldWriteComponent implements OnInit {

  public dateControl: FormControl;

  public ngOnInit() {
    this.dateControl = this.registerControl(new FormControl(this.caseField.value)) as FormControl;
  }

  public isDateTime(): boolean {
    return this.caseField.field_type.id === 'DateTime';
  }

  public getId() {
    return this.caseField.getHierachicalId();
  }

  /** Hint and visible error ids for each date input, so screen readers announce them (GOV.UK date input). */
  public describedBy(): string | null {
    const ids = [];
    if (this.caseField.hint_text) {
      ids.push(`${this.id()}-hint`);
    }
    if (this.dateControl?.errors && (this.dateControl.dirty || this.dateControl.touched)) {
      ids.push(`${this.id()}-error`);
    }
    return ids.length ? ids.join(' ') : null;
  }
}
