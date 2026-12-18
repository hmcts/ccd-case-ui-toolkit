import { Component, Input, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormControl } from '@angular/forms';
import { AbstractFieldReadComponent } from '../base-field/abstract-field-read.component';

@Component({
  selector: 'ccd-read-money-gbp-field',
  template: `@if (isNumber()) {<span class="text-16">{{value / 100 | currency:'GBP':'symbol'}}</span>}`,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class ReadMoneyGbpFieldComponent extends AbstractFieldReadComponent implements OnInit {

  @Input()
  public amount: any;
  public value: any;

  public ngOnInit(): void {
    if (this.amount) {
      this.value = this.amount;
    } else if (this.caseField) {
      this.registerControl(new FormControl(this.caseField.value));
      this.value = this.caseField.value;
    }
  }

  public isNumber(): boolean {
    return null !== this.value && !Number.isNaN(Number(this.value));
  }

}
