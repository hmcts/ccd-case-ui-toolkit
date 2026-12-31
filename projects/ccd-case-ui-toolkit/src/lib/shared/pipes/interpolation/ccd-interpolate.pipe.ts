import { Pipe, PipeTransform } from '@angular/core';
import { PlaceholderService } from '../../directives/substitutor/services/placeholder.service';
import { CaseField } from '../../domain/definition/case-field.model';
import { FieldsUtils } from '../../services/fields/fields.utils';

/**
 * Interpolate given values by substituting placeholder keys in the values with 
 * matching values in the specified CaseFields or 
 */
@Pipe({
  name: 'ccdInterpolate',
  standalone: false
})
export class CcdInterpolatePipe implements PipeTransform {

  constructor(
    private readonly placeholderService: PlaceholderService, 
    private readonly fieldsUtils: FieldsUtils) {
  }

  /**
   * Performs interpolation: requires at least CaseFields but can also extra values from any object.
   * Generally, this is a FormGroup where the rawValues are required.
   */
  public transform(valueToInterpolate: string, caseFields: CaseField[], anyObject?: any): any {
    const caseFieldValues = this.getReadOnlyAndFormFields(anyObject, caseFields);
    const result = this.placeholderService.resolvePlaceholders(caseFieldValues, valueToInterpolate);
    return result;
  }

  private getReadOnlyAndFormFields(anyObject: any | undefined, caseFields: CaseField[]): any {
    return this.fieldsUtils.mergeLabelCaseFieldsAndFormFields(caseFields, anyObject || {});
  }
}
