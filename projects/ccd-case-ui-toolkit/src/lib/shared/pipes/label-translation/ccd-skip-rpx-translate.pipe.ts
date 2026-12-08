import { Pipe, PipeTransform } from '@angular/core';
import { CaseField } from '../../domain/definition/case-field.model';

@Pipe({
  name: 'ccdSkipRpxTranslate',
  // The substitutor updates flags asynchronously without replacing the field object.
  pure: false,
  standalone: true
})
export class CcdSkipRpxTranslatePipe implements PipeTransform {
  public transform(field: Partial<Pick<CaseField, 'isTranslated' | 'labelRequiresInterpolation'>> | null | undefined): boolean {
    return !!field && (!!field.isTranslated || !!field.labelRequiresInterpolation);
  }
}
