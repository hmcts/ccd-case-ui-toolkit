import { ChangeDetectorRef, Directive, Input, OnDestroy, OnInit, Optional, SkipSelf } from '@angular/core';
import { AbstractControl, FormGroup } from '@angular/forms';

import { CaseField } from '../../domain/definition/case-field.model';
import { FieldsUtils } from '../../services/fields/fields.utils';
import { PlaceholderService } from './services/placeholder.service';
import { RpxTranslationService } from 'rpx-xui-translation';
import { filter, map, skip, Subscription, take } from 'rxjs';

@Directive({
  selector: '[ccdLabelSubstitutor]',
  standalone: false
})
/**
 * Checks all labels and substitutes any placholders that reference other fields values.
 */
export class LabelSubstitutorDirective implements OnInit, OnDestroy {

  @Input() public caseField: CaseField;
  @Input() public contextFields: CaseField[] = [];
  @Input() public formGroup: FormGroup | AbstractControl | undefined;
  @Input() public elementsToSubstitute: string[] = ['label', 'hint_text'];

  private initialLabel: string;
  private initialHintText: string;
  private languageSubscription: Subscription;
  private templateTranslationSubscription?: Subscription;
  private ownedElements: string[] = [];

  constructor(
    private readonly fieldsUtils: FieldsUtils,
    private readonly placeholderService: PlaceholderService,
    private readonly rpxTranslationService: RpxTranslationService,
    private readonly cdr: ChangeDetectorRef,
    @Optional() @SkipSelf() private readonly parentSubstitutor: LabelSubstitutorDirective
  ) {}

  public ngOnInit(): void {
    // The same field can be rendered inside another substitutor with a richer form context.
    this.ownedElements = this.elementsToSubstitute.filter(element => !this.hasAncestorOwner(element));
    if (!this.ownedElements.length) {
      return;
    }

    if (this.shouldSubstitute('label')) {
      this.initialLabel = this.caseField.label;
      this.noCacheProcessing();
      this.caseField.originalLabel = this.caseField.originalLabel || this.caseField.label;
    }
    if (this.shouldSubstitute('hint_text')) {
      this.initialHintText = this.caseField.hint_text;
    }
    this.formGroup = this.formGroup || new FormGroup({});

    this.languageSubscription = this.rpxTranslationService.language$.pipe(
      skip(1)
    ).subscribe(() => {
      this.onLanguageChange();
    });

    this.applySubstitutions();
  }

  private noCacheProcessing() {
    // Pattern ensures [NOCACHE] is inside ${...} and has other content (field name)
    // Must have at least one character before or after [NOCACHE] inside the placeholder
    const placeholderPattern = /\$\{(?:[^}]*\[NOCACHE\][^}]+|[^}]+\[NOCACHE\][^}]*)\}/;

    if (this.caseField?.label && placeholderPattern.test(this.caseField.label)) {
      // Remove [NOCACHE] only when it appears inside ${...} placeholders
      // This regex matches ${...} and removes [NOCACHE] only within those patterns
      this.caseField.noCacheLabel = this.caseField.label.replace(/\$\{([^}]*)\[NOCACHE\]([^}]*)\}/g, '${$1$2}');
      this.caseField.label = this.caseField.noCacheLabel;
    } else if (this.caseField?.noCacheLabel) {
      if (this.formGroup !== undefined) {
        this.caseField.label = this.caseField?.noCacheLabel;
      }
    }
  }

  private applySubstitutions(): void {
    this.templateTranslationSubscription?.unsubscribe();
    const fields: object = this.getReadOnlyAndFormFields();
    if (this.shouldSubstitute('label')) {
      this.caseField.labelRequiresInterpolation = false;
      this.applyLabelSubstitution(fields);
    }
    if (this.shouldSubstitute('hint_text')) {
      this.caseField.hint_text = this.resolvePlaceholders(fields, this.caseField.hint_text);
    }
    if (this.shouldSubstitute('value')) {
      this.caseField.value = this.resolvePlaceholders(fields, this.caseField.value);
    }
  }

  private applyLabelSubstitution(fields: object): void {
    const currentLabel = this.caseField.label;
    // `originalLabel` stores the label exactly as it came from the server, before any
    // placeholder values were inserted. That gives us a clean starting point when the user
    // changes language or returns to the page later.
    const originalLabel = this.caseField.originalLabel || currentLabel;
    this.caseField.labelRequiresInterpolation = this.placeholderService.hasPlaceholders(originalLabel);
    if (!this.caseField.labelRequiresInterpolation) {
      // Static labels remain the render layer's responsibility.
      this.setLabelState(currentLabel);
      return;
    }

    const substitutedCurrentLabel = this.resolvePlaceholders(fields, currentLabel);

    // Classify from the original template even when replacement values are unavailable.
    this.caseField.originalLabel = this.caseField.originalLabel || originalLabel;
    const substitutedOriginalLabel = originalLabel === currentLabel
      ? substitutedCurrentLabel
      : this.resolvePlaceholders(fields, originalLabel);
    const substitutedLabel = substitutedCurrentLabel || substitutedOriginalLabel;
    this.applyTranslatedLabelState(originalLabel, substitutedLabel);
  }


  private applyTranslatedLabelState(
    originalLabel: string,
    substitutedLabel: string
  ): void {

    // Keep the original-template classification while Welsh is pending or unavailable.
    this.setLabelState(substitutedLabel, false);

    if (this.rpxTranslationService.language !== 'cy') {
      return;
    }

    this.templateTranslationSubscription = this.rpxTranslationService
      .getTranslation$(originalLabel)
      .pipe(
        filter(translatedTemplate => this.rpxTranslationService.language === 'cy'
          && !!translatedTemplate?.trim()
          && !translatedTemplate.includes('[Translation in progress]')
          && translatedTemplate.trim() !== originalLabel.trim()),
        // Delayed translations must use the latest form/context values.
        map(translatedTemplate => this.resolvePlaceholders(this.getReadOnlyAndFormFields(), translatedTemplate)),
        filter(resolvedLabel => !!resolvedLabel?.trim()),
        // Complete safely even when a cached Welsh template is emitted synchronously.
        take(1)
      )
      .subscribe(resolvedLabel => {
        this.setLabelState(resolvedLabel, resolvedLabel !== substitutedLabel);
        this.cdr.markForCheck();
      });
  }

  private setLabelState(label: string, isTranslated = false): void {
    this.caseField.label = label;
    this.caseField.isTranslated = isTranslated;
  }

  private onLanguageChange(): void {
    this.resetToInitialValues(true);
    this.applySubstitutions();
  }

  private resetToInitialValues(isLanguageChange = false): void {
    if (this.shouldSubstitute('label') && this.caseField) {
      if (isLanguageChange && this.caseField.originalLabel) {
        this.caseField.label = this.caseField.originalLabel;
      }
      if (!isLanguageChange && this.initialLabel) {
        this.caseField.label = this.initialLabel;
      }
      this.caseField.isTranslated = false;
      this.caseField.labelRequiresInterpolation = false;
    }
    if (this.shouldSubstitute('hint_text') && this.initialHintText) {
      this.caseField.hint_text = this.initialHintText;
    }
  }

  public ngOnDestroy(): void {
    if (!this.ownedElements.length) {
      return;
    }
    this.resetToInitialValues();
    if (this.languageSubscription) {
      this.languageSubscription.unsubscribe();
    }
    if (this.templateTranslationSubscription) {
      this.templateTranslationSubscription.unsubscribe();
    }
  }

  private shouldSubstitute(element: string): boolean {
    return this.ownedElements.includes(element);
  }

  private hasAncestorOwner(element: string): boolean {
    for (let ancestor = this.parentSubstitutor; ancestor; ancestor = ancestor.parentSubstitutor) {
      if (ancestor.caseField === this.caseField && ancestor.shouldSubstitute(element)) {
        return true;
      }
    }
    return false;
  }

  private getReadOnlyAndFormFields(): object {
    const formFields: object = this.getFormFieldsValuesIncludingDisabled();
    // TODO: Delete following line when @Input contextFields is fixed - https://tools.hmcts.net/jira/browse/RDM-3504
    const uniqueContextFields: CaseField[] = this.removeDuplicates(this.contextFields);
    return this.fieldsUtils.mergeLabelCaseFieldsAndFormFields(uniqueContextFields, formFields);
  }

  private removeDuplicates(original: CaseField[]): CaseField[] {
    const unique: CaseField[] = [];
    original.forEach(caseField => {
      const isUnique = unique.filter(e => e.id === caseField.id).length === 0;
      if (isUnique) {
        unique.push(caseField);
      }
    });
    return unique;
  }

  private getFormFieldsValuesIncludingDisabled(): object {
    return this.formGroup.getRawValue();
  }

  private resolvePlaceholders(fields: object, stringToResolve: string): string {
    return this.placeholderService.resolvePlaceholders(fields, stringToResolve);
  }
}
