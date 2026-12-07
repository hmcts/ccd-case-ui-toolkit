import { ChangeDetectorRef, Component, Input, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { debounceTime, Subscription } from 'rxjs';
import { CaseField } from '../../../domain/definition';

@Component({
  selector: 'ccd-case-title',
  templateUrl: './case-title.html',
  standalone: false
})
export class CaseTitleComponent implements OnChanges, OnDestroy {
  @Input() public template = '';
  @Input() public caseFields: CaseField[] = [];
  @Input() public formGroup?: AbstractControl;
  @Input() public demoteHeading = false;

  public titleFields: CaseField[] = [];
  public readonly elementsToSubstitute = ['label'];

  private formSubscription?: Subscription;

  constructor(private readonly cdr: ChangeDetectorRef) {}

  public ngOnChanges(changes: SimpleChanges): void {
    if (changes.formGroup) {
      this.formSubscription?.unsubscribe();
      // Wait until the parent form has incorporated the control's latest value.
      this.formSubscription = this.formGroup?.valueChanges.pipe(debounceTime(0)).subscribe(() => {
        this.refreshTitle();
        this.cdr.markForCheck();
      });
    }
    this.refreshTitle();
  }

  public formatTitle(title: string | null): string {
    return this.demoteHeading && title ? title.replace(/^#(?!#)(\s+)/, '##$1') : title || '';
  }

  public ngOnDestroy(): void {
    this.formSubscription?.unsubscribe();
  }

  private refreshTitle(): void {
    // A new, private field also recreates the directive and cancels its old subscription.
    this.titleFields = this.template ? [Object.assign(new CaseField(), {
      id: 'caseTitle',
      field_type: { id: 'Label', type: 'Label' },
      label: this.template,
      originalLabel: this.template
    })] : [];
  }
}
