import { Component, ComponentFactoryResolver, ComponentRef, Injector, Input, OnChanges, OnDestroy, OnInit, SimpleChanges,
  ViewChild, ViewContainerRef } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { plainToClassFromExist } from 'class-transformer';
import { CaseField } from '../../../domain/definition/case-field.model';
import { PaletteService } from '../palette.service';
import { AbstractFieldReadComponent } from './abstract-field-read.component';

const FIX_CASEFIELD_FOR = ['FixedList', 'DynamicList', 'DynamicMultiSelectList'];

@Component({
  selector: 'ccd-field-read',
  templateUrl: './field-read.html',
  standalone: false
})
export class FieldReadComponent extends AbstractFieldReadComponent implements OnInit, OnChanges, OnDestroy {
  @Input()
  public withLabel = false;

  @Input()
  public formGroup: FormGroup = new FormGroup({});

  @Input()
  public caseFields: CaseField[] = [];


  @ViewChild('fieldContainer', { static: false, read: ViewContainerRef })
  public fieldContainer: ViewContainerRef;
  private componentRef: ComponentRef<any>;
  private destroyed = false;

  constructor(private readonly resolver: ComponentFactoryResolver, private readonly paletteService: PaletteService) {
    super();
  }

  public ngOnInit(): void {
    // Ensure all field values are resolved by label interpolation before the component is fully initialised.
    Promise.resolve(null).then(() => {
      if (!this.fieldContainer || this.destroyed) {
        return;
      }
      const componentClass = this.paletteService.getFieldComponentClass(this.caseField, false);
      const injector = Injector.create({
        providers: [],
        parent: this.fieldContainer?.injector
      });

      this.componentRef = this.resolver.resolveComponentFactory(componentClass).create(injector);
      this.applyInputsToChild();
      this.fieldContainer.insert(this.componentRef.hostView);
    });
  }

  public ngOnChanges(changes: SimpleChanges): void {
    if (this.componentRef && (changes.caseField || changes.caseFields || changes.formGroup || changes.topLevelFormGroup
      || changes.idPrefix || changes.parent || changes.caseReference || changes.context)) {
      this.applyInputsToChild();
      this.componentRef.changeDetectorRef.detectChanges();
    }
  }

  public ngOnDestroy(): void {
    this.destroyed = true;
  }

  private applyInputsToChild(): void {
    // Keep list fields as CaseField instances on initial assignment and subsequent updates.
    if (FIX_CASEFIELD_FOR.indexOf(this.caseField.field_type.type) > -1 && !(this.caseField instanceof CaseField)) {
      this.caseField = plainToClassFromExist(new CaseField(), this.caseField);
    }
    this.componentRef.instance['caseField'] = this.caseField;
    this.componentRef.instance['caseFields'] = this.caseFields;
    this.componentRef.instance['formGroup'] = this.formGroup;
    this.componentRef.instance['topLevelFormGroup'] = this.topLevelFormGroup;
    this.componentRef.instance['idPrefix'] = this.idPrefix;
    this.componentRef.instance['parent'] = this.parent;
    this.componentRef.instance['caseReference'] = this.caseReference;
    this.componentRef.instance['context'] = this.context;
    this.componentRef.instance['labelCanBeTranslated'] = this.labelCanBeTranslated(this.caseField);
  }

  private labelCanBeTranslated(caseField: CaseField): boolean {
    return !!(caseField.field_type.type === 'Label' && caseField.label);
  }
}
