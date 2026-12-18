import { Component, EventEmitter, Input, OnInit, Output, ChangeDetectionStrategy } from '@angular/core';
import { CaseEditValidationError } from '../../commons/case-edit-data/case-edit-validation.model';
import { READ_ACCESS } from '../../domain/case-view/access-types.model';
import { Jurisdiction } from '../../domain/definition/jurisdiction.model';
import { DefinitionsService } from '../../services/definitions/definitions.service';

@Component({
  selector: 'ccd-case-list-filters',
  templateUrl: './case-list-filters.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class CaseListFiltersComponent implements OnInit {

  @Input()
  public defaults;

  @Output()
  public onApply: EventEmitter<any> = new EventEmitter();

  @Output()
  public onReset: EventEmitter<any> = new EventEmitter();

  @Output()
  public validationErrors: EventEmitter<CaseEditValidationError[]> = new EventEmitter<CaseEditValidationError[]>();

  public jurisdictions: Jurisdiction[];
  public isVisible: boolean;

  constructor(
    private readonly definitionsService: DefinitionsService,
  ) {
  }

  public ngOnInit(): void {
    this.isVisible = false;

    this.definitionsService.getJurisdictions(READ_ACCESS)
      .subscribe(jurisdictions => {
        this.isVisible = jurisdictions.length > 0;
        this.jurisdictions = jurisdictions;
      });
  }

  public onWrapperApply(value) {
    this.onApply.emit(value);
  }

  public onWrapperReset(value) {
    this.onReset.emit(value);
  }

  public onWrapperValidationErrors(errors: CaseEditValidationError[]): void {
    this.validationErrors.emit(errors);
  }

}
