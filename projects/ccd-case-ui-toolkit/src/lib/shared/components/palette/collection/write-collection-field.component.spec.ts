import { DebugElement } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { MockComponent } from 'ng2-mock-component';
import { BehaviorSubject, of } from 'rxjs';
import { CaseField, FieldType } from '../../../domain/definition';
import { createAProfile } from '../../../domain/profile/profile.test.fixture';
import { ProfileNotifier } from '../../../services';
import { FormValidatorsService } from '../../../services/form';
import { MockFieldLabelPipe } from '../../../test/mock-field-label.pipe';
import { MockRpxTranslatePipe } from '../../../test/mock-rpx-translate.pipe';
import { RemoveDialogComponent } from '../../dialogs/remove-dialog';
import { PaletteUtilsModule } from '../utils';
import { CollectionCreateCheckerService } from './collection-create-checker.service';
import { WriteCollectionFieldComponent } from './write-collection-field.component';

import createSpyObj = jasmine.createSpyObj;
import any = jasmine.any;
const FIELD_ID = 'Values';
const SIMPLE_FIELD_TYPE: FieldType = {
  id: 'Text',
  type: 'Collection',
  collection_field_type: {
    id: 'Text',
    type: 'Text'
  }
};
const COMPLEX_FIELD_TYPE: FieldType = {
  id: 'Address',
  type: 'Collection',
  collection_field_type: {
    id: 'Address',
    type: 'Complex'
  }
};

const DYNAMIC_FIELD_TYPE: FieldType = {
  id: 'Address',
  type: 'Collection',
  collection_field_type: {
    id: 'DynamicRadioList',
    type: 'Complex'
  }
};

const VALUES = [
  {
    id: '123',
    value: 'v1'
  },
  {
    id: '456',
    value: 'v2'
  }
];
const $WRITE_FIELDS = By.css('ccd-field-write');
const $ADD_BUTTON_TOP = By.css('.write-collection-add-item__top');
const $ADD_BUTTON_BOTTOM = By.css('.write-collection-add-item__bottom');
const $REMOVE_BUTTONS = By.css('.collection-title .button.button-secondary');

const fieldWriteComponent = MockComponent({
  selector: 'ccd-field-write',
  inputs: ['caseField', 'caseFields', 'formGroup', 'idPrefix', 'isExpanded', 'parent', 'isInSearchBlock']
});
const fieldReadComponent = MockComponent({
  selector: 'ccd-field-read',
  inputs: ['caseField', 'caseFields', 'formGroup', 'context']
});

describe('WriteCollectionFieldComponent', () => {
  let fixture: ComponentFixture<WriteCollectionFieldComponent>;
  let component: WriteCollectionFieldComponent;
  let de: DebugElement;
  let formValidatorService: any;
  let dialog: any;
  let dialogRef: any;
  let profileNotifier: any;
  let caseField: CaseField;
  let formGroup: FormGroup;
  let collectionCreateCheckerService: CollectionCreateCheckerService;

  beforeEach(waitForAsync(() => {
    formValidatorService = createSpyObj<FormValidatorsService>('formValidatorService', ['addValidators']);
    dialogRef = createSpyObj<MatDialogRef<RemoveDialogComponent>>('MatDialogRef', ['afterClosed']);
    dialogRef.afterClosed.and.returnValue(of());
    dialog = createSpyObj<MatDialog>('MatDialog', ['open']);
    dialog.open.and.returnValue(dialogRef);
    caseField = (({
      id: FIELD_ID,
      label: 'X',
      field_type: SIMPLE_FIELD_TYPE,
      display_context: 'OPTIONAL',
      display_context_parameter: '#COLLECTION(allowInsert)',
      value: VALUES.slice(0),
      acls: [
        {
          role: 'caseworker-divorce',
          create: true,
          read: true,
          update: true,
          delete: true
        }
      ]
    }) as CaseField);
    formGroup = new FormGroup({
      field1: new FormControl()
    });

    profileNotifier = new ProfileNotifier();
    profileNotifier.profile = new BehaviorSubject(createAProfile()).asObservable();

    collectionCreateCheckerService = new CollectionCreateCheckerService();

    TestBed
      .configureTestingModule({
        imports: [
          ReactiveFormsModule,
          PaletteUtilsModule,
          fieldWriteComponent,
          fieldReadComponent
        ],
        declarations: [
          WriteCollectionFieldComponent,
          MockRpxTranslatePipe,
          MockFieldLabelPipe
        ],
        providers: [
          { provide: FormValidatorsService, useValue: formValidatorService },
          { provide: MatDialog, useValue: dialog },
          { provide: ProfileNotifier, useValue: profileNotifier },
          { provide: CollectionCreateCheckerService, useValue: collectionCreateCheckerService },
          RemoveDialogComponent
        ]
      })
      .compileComponents();

    fixture = TestBed.createComponent(WriteCollectionFieldComponent);
    component = fixture.componentInstance;
    component.caseField = caseField;
    component.caseFields = [caseField];
    component.formGroup = formGroup;
    component.ngOnInit();
    de = fixture.debugElement;
    fixture.detectChanges();
  }));

  afterEach(() => {
    fixture.destroy();
  });

  describe('item label translation guards', () => {
    let translateSpy: jasmine.Spy;
    const headings = () => de.queryAll(By.css('.collection-title h3'))
      .map(element => element.nativeElement.textContent);
    const removeLabels = () => de.queryAll($REMOVE_BUTTONS)
      .map(element => element.attributes['aria-label']);

    beforeEach(() => {
      translateSpy = spyOn(MockRpxTranslatePipe.prototype, 'transform')
        .and.callFake((value: string) => `Translated: ${value}`);
      // Install the spy before the new view's pure pipes cache their first results.
      fixture.destroy();
      fixture = TestBed.createComponent(WriteCollectionFieldComponent);
      component = fixture.componentInstance;
      component.caseField = caseField;
      component.caseFields = [caseField];
      component.formGroup = new FormGroup({ field1: new FormControl() });
      de = fixture.debugElement;
    });

    it('should retain ordinary item label translation and existing numbering', () => {
      fixture.detectChanges();

      expect(headings()).toEqual(['Translated: X', 'Translated: X 2']);
      expect(translateSpy).toHaveBeenCalledWith('X');
      expect(translateSpy).toHaveBeenCalledWith('X 2');
      expect(removeLabels()).toEqual(['Translated: Remove X', 'Translated: Remove X 2']);
    });

    [false, true].forEach(isTranslated => {
      const flag = `labelRequiresInterpolation (isTranslated=${isTranslated})`;
      it(`should render item labels directly when ${flag} is true and translate only the Remove command`, () => {
        component.caseField.label = 'Contact PRIVATE_NAME';
        component.caseField.labelRequiresInterpolation = true;
        component.caseField.isTranslated = isTranslated;
        fixture.detectChanges();

        expect(headings()).toEqual(['Contact PRIVATE_NAME', 'Contact PRIVATE_NAME 2']);
        expect(removeLabels()).toEqual([
          'Translated: Remove Contact PRIVATE_NAME',
          'Translated: Remove Contact PRIVATE_NAME 2'
        ]);
        expect(translateSpy).toHaveBeenCalledWith('Remove');
        expect(translateSpy.calls.allArgs().some(args => args[0]?.includes('PRIVATE_NAME'))).toBe(false);
        de.queryAll($WRITE_FIELDS).forEach(element => {
          expect(element.componentInstance.caseField.isTranslated).not.toBe(true);
          expect(element.componentInstance.caseField.labelRequiresInterpolation).not.toBe(true);
        });
      });
    });

    it('should display locally handled English fallback and Welsh updates without another lookup', () => {
      component.caseField.labelRequiresInterpolation = true;
      component.caseField.label = 'Contact PRIVATE_NAME';
      fixture.detectChanges();
      expect(headings()).toEqual(['Contact PRIVATE_NAME', 'Contact PRIVATE_NAME 2']);

      component.caseField.label = 'Cyswllt PRIVATE_NAME';
      component.caseField.isTranslated = true;
      fixture.detectChanges();

      expect(headings()).toEqual(['Cyswllt PRIVATE_NAME', 'Cyswllt PRIVATE_NAME 2']);
      expect(removeLabels()).toEqual([
        'Translated: Remove Cyswllt PRIVATE_NAME',
        'Translated: Remove Cyswllt PRIVATE_NAME 2'
      ]);
      expect(translateSpy.calls.allArgs().some(args => args[0]?.includes('PRIVATE_NAME'))).toBe(false);
    });
  });

  it('should render a row with a write field for each items', () => {
    const writeFields = de.queryAll($WRITE_FIELDS);

    expect(writeFields.length).toEqual(2);
  });

  it('should pass ID, type and value to child field', () => {
    const field1 = de.queryAll($WRITE_FIELDS)[0].componentInstance;

    expect(field1.caseField.id).toEqual('value');
    expect(field1.caseField.value).toEqual(VALUES[0].value);
    expect(field1.caseField.field_type instanceof FieldType).toBeTruthy();
    expect(field1.caseField.field_type.id).toEqual(SIMPLE_FIELD_TYPE.collection_field_type.id);
    expect(field1.caseField.field_type.type).toEqual(SIMPLE_FIELD_TYPE.collection_field_type.type);
  });

  it('should pass ID prefix without index when simple type', () => {
    const field1 = de.queryAll($WRITE_FIELDS)[0].componentInstance;
    const field2 = de.queryAll($WRITE_FIELDS)[1].componentInstance;

    expect(field1.idPrefix).toEqual(`${caseField.id}_`);
    expect(field2.idPrefix).toEqual(`${caseField.id}_`);
  });

  it('should pass ID prefix with index when Complex type', () => {
    caseField.field_type = COMPLEX_FIELD_TYPE;
    component.ngOnInit();
    fixture.detectChanges();

    const field1 = de.queryAll($WRITE_FIELDS)[0].componentInstance;
    const field2 = de.queryAll($WRITE_FIELDS)[1].componentInstance;

    expect(field1.idPrefix).toEqual(`${caseField.id}_${0}_`);
    expect(field2.idPrefix).toEqual(`${caseField.id}_${1}_`);
  });

  it('should assign stable unique uid values to collection items', () => {
    expect(component.collItems[0].uid).toBeDefined();
    expect(component.collItems[1].uid).toBeDefined();
    expect(component.collItems[0].uid).not.toEqual(component.collItems[1].uid);
    expect(component.trackByCollectionItem(0, component.collItems[0] as any)).toEqual(component.collItems[0].uid);
    expect(component.trackByCollectionItem(1, component.collItems[1] as any)).toEqual(component.collItems[1].uid);
  });

  it('should add empty item to collection when add button is clicked', () => {
    const addButton = de.query($ADD_BUTTON_TOP);

    addButton.nativeElement.click();
    fixture.detectChanges();

    const writeFields = de.queryAll($WRITE_FIELDS);

    expect(writeFields.length).toEqual(3);

    const addedField = writeFields[2].componentInstance;

    // Show empty case field
    expect(addedField.caseField.id).toEqual('value');
    expect(addedField.caseField.value).toBeNull();
    expect(addedField.caseField.field_type instanceof FieldType).toBeTruthy();
    expect(addedField.caseField.field_type.id).toEqual(SIMPLE_FIELD_TYPE.collection_field_type.id);
    expect(addedField.caseField.field_type.type).toEqual(SIMPLE_FIELD_TYPE.collection_field_type.type);
  });

  it('should scroll when item added with top button', waitForAsync(() => {
    const addButton = de.query($ADD_BUTTON_TOP);
    const getElementByIdSpy = spyOn(document, 'getElementById').and.callThrough();
    const scrollToSpy = spyOn(window, 'scrollTo');

    addButton.nativeElement.dispatchEvent(new Event('click'));

    const writeFields = de.queryAll($WRITE_FIELDS);
    const lastIndex = writeFields.length - 1;

    fixture.detectChanges();

    fixture.whenStable().then(() => {
      expect(getElementByIdSpy).toHaveBeenCalledWith(`${FIELD_ID}_${lastIndex}`);
      expect(scrollToSpy).toHaveBeenCalledWith({ top: any(Number), behavior: 'smooth' });
    });
  }));

  it('should not scroll when the collection item target cannot be found', () => {
    const getElementByIdSpy = spyOn(document, 'getElementById').and.returnValue(null);
    const scrollToSpy = spyOn(window, 'scrollTo');

    (component as any).scrollToCollectionItem('missing-target');

    expect(getElementByIdSpy).toHaveBeenCalledWith('missing-target');
    expect(scrollToSpy).not.toHaveBeenCalled();
  });

  it('should NOT scroll when item added with bottom button', waitForAsync(() => {
    const addButton = de.query($ADD_BUTTON_BOTTOM);
    const scrollToSpy = spyOn(window, 'scrollTo');

    addButton.nativeElement.click();
    fixture.detectChanges();

    expect(scrollToSpy).not.toHaveBeenCalled();
  }));

  it('should have 1 Remove button per item', () => {
    const removeButtons = de.queryAll($REMOVE_BUTTONS);

    expect(removeButtons.length).toBe(VALUES.length);
  });

  it('should display removal confirmation dialog when remove button is clicked', () => {
    const tempCaseField = ({
      ...caseField,
      display_context_parameter: '#COLLECTION(allowInsert,allowDelete)'
    }) as CaseField;
    component.caseFields = [tempCaseField];
    component.caseField = tempCaseField;
    component.ngOnInit();
    fixture.detectChanges();
    const removeButtons = de.queryAll($REMOVE_BUTTONS);

    const removeFirstButton = removeButtons[0];
    removeFirstButton.nativeElement.click();
    fixture.detectChanges();

    expect(dialog.open).toHaveBeenCalledWith(RemoveDialogComponent, any(Object));
  });

  it('should remove item from collection when remove button is clicked and confirmed', () => {
    const tempCaseField = ({
      ...caseField,
      display_context_parameter: '#COLLECTION(allowInsert,allowDelete)'
    }) as CaseField;
    component.caseField = tempCaseField;
    component.caseFields = [tempCaseField];
    fixture.detectChanges();
    // Confirm removal through mock dialog
    dialogRef.afterClosed.and.returnValue(of('Remove'));

    const removeButtons = de.queryAll($REMOVE_BUTTONS);

    const removeFirstButton = removeButtons[0];
    removeFirstButton.nativeElement.click();
    fixture.detectChanges();

    const writeFields = de.queryAll($WRITE_FIELDS);
    expect(writeFields.length).toBe(VALUES.length - 1);

    expect(component.formArray.controls.length).toBe(1);
    expect(component.formArray.controls[0].value).toEqual(VALUES[1]);
  });

  it('should keep the surviving item uid stable after a removal', () => {
    const initialUids = component.collItems.map(item => item.uid);
    const tempCaseField = ({
      ...caseField,
      display_context_parameter: '#COLLECTION(allowInsert,allowDelete)'
    }) as CaseField;
    component.caseField = tempCaseField;
    component.caseFields = [tempCaseField];
    fixture.detectChanges();
    dialogRef.afterClosed.and.returnValue(of('Remove'));

    const removeButtons = de.queryAll($REMOVE_BUTTONS);
    removeButtons[0].nativeElement.click();
    fixture.detectChanges();

    expect(component.collItems.length).toBe(1);
    expect(component.collItems[0].uid).toEqual(initialUids[1]);
    expect(component.trackByCollectionItem(0, component.collItems[0] as any)).toEqual(initialUids[1]);
  });

  it('should NOT remove item from collection when remove button is clicked and declined', () => {
    // Declined removal through mock dialog
    dialogRef.afterClosed.and.returnValue(of('Cancel'));

    const removeButtons = de.queryAll($REMOVE_BUTTONS);

    const removeFirstButton = removeButtons[0];
    removeFirstButton.nativeElement.click();
    fixture.detectChanges();

    const writeFields = de.queryAll($WRITE_FIELDS);
    expect(writeFields.length).toBe(VALUES.length);
  });

  it('should handle null or undefined values as empty array', () => {
    caseField.value = null;
    component.ngOnInit();
    fixture.detectChanges();

    const fields = de.queryAll($WRITE_FIELDS);
    expect(fields.length).toBe(0);
  });

  it('should focus first non-radio control in last collection item', () => {
    const root = (component as any).items.last?.nativeElement as HTMLElement;
    expect(root).toBeTruthy();

    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.className = 'form-control';
    const text = document.createElement('input');
    text.type = 'text';
    text.className = 'form-control';
    root.appendChild(radio);
    root.appendChild(text);

    spyOn(radio, 'focus');
    spyOn(text, 'focus');

    (component as any).focusLastItem();

    expect(radio.focus).not.toHaveBeenCalled();
    expect(text.focus).toHaveBeenCalled();
  });

  it('should focus a non-input form control if it appears first', () => {
    const root = (component as any).items.last?.nativeElement as HTMLElement;
    expect(root).toBeTruthy();

    const select = document.createElement('select');
    select.className = 'form-control';
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'form-control';
    root.appendChild(select);
    root.appendChild(input);

    spyOn(select, 'focus');
    spyOn(input, 'focus');

    (component as any).focusLastItem();

    expect(select.focus).toHaveBeenCalled();
    expect(input.focus).not.toHaveBeenCalled();
  });

  it('should not throw when no collection items exist', () => {
    caseField.value = [];
    component.ngOnInit();
    fixture.detectChanges();

    expect(() => (component as any).focusLastItem()).not.toThrow();
  });
});

describe('WriteCollectionFieldComponent CRUD impact', () => {
  const collectionValues = [
    {
      id: '123',
      value: 'v1'
    },
    {
      value: 'v2'
    }
  ];

  let fixture: ComponentFixture<WriteCollectionFieldComponent>;
  let component: WriteCollectionFieldComponent;
  let de: DebugElement;
  let formValidatorService: any;
  let dialog: any;
  let dialogRef: any;
  let profileNotifier: any;
  let caseField: CaseField;
  let formGroup: FormGroup;
  let collectionCreateCheckerService: CollectionCreateCheckerService;

  beforeEach(waitForAsync(() => {
    formValidatorService = createSpyObj<FormValidatorsService>('formValidatorService', ['addValidators']);
    dialogRef = createSpyObj<MatDialogRef<RemoveDialogComponent>>('MatDialogRef', ['afterClosed']);
    dialogRef.afterClosed.and.returnValue(of());
    dialog = createSpyObj<MatDialog>('MatDialog', ['open']);
    dialog.open.and.returnValue(dialogRef);
    caseField = (({
      id: FIELD_ID,
      label: 'X',
      field_type: SIMPLE_FIELD_TYPE,
      display_context: 'OPTIONAL',
      value: collectionValues.slice(),
      acls: [
        {
          role: 'caseworker-divorce',
          create: false,
          read: true,
          update: true,
          delete: false
        }
      ]
    }) as CaseField);
    formGroup = new FormGroup({
      field1: new FormControl()
    });

    profileNotifier = new ProfileNotifier();
    profileNotifier.profile = new BehaviorSubject(createAProfile()).asObservable();

    collectionCreateCheckerService = new CollectionCreateCheckerService();

    TestBed
      .configureTestingModule({
        imports: [
          ReactiveFormsModule,
          PaletteUtilsModule,
          fieldWriteComponent,
          fieldReadComponent
        ],
        declarations: [
          WriteCollectionFieldComponent,
          MockRpxTranslatePipe,
          MockFieldLabelPipe
        ],
        providers: [
          { provide: FormValidatorsService, useValue: formValidatorService },
          { provide: MatDialog, useValue: dialog },
          { provide: ProfileNotifier, useValue: profileNotifier },
          { provide: CollectionCreateCheckerService, useValue: collectionCreateCheckerService },
          RemoveDialogComponent
        ]
      })
      .compileComponents();

    fixture = TestBed.createComponent(WriteCollectionFieldComponent);
    component = fixture.componentInstance;
    component.caseField = caseField;
    component.caseFields = [caseField];
    component.formGroup = formGroup;
    component.ngOnInit();
    de = fixture.debugElement;
    fixture.detectChanges();
  }));

  it('should disable remove buttons when user does not have DELETE right', () => {
    const removeButtons = de.queryAll($REMOVE_BUTTONS);

    expect(removeButtons[0].nativeElement.disabled).toBe(true);
  });

  it('should not disable remove buttons for newly added items even when user does not have DELETE right', () => {
    const removeButtons = de.queryAll($REMOVE_BUTTONS);

    expect(removeButtons[1].nativeElement.disabled).toBe(false);
  });

  it('should disable add button when user does not have CREATE right', () => {
    const addButton = de.query($ADD_BUTTON_TOP);

    expect(addButton.nativeElement.disabled).toBe(true);
  });

  it('should render a row with a write field for each items', () => {
    const writeFields = de.queryAll($WRITE_FIELDS);

    expect(writeFields.length).toEqual(2);
  });
});

describe('WriteCollectionFieldComponent CRUD impact - Update False', () => {
  const USER_HAS_UPDATE_ROLE = false;
  const collectionValues = [
    {
      id: '123',
      value: 'v1'
    },
    {
      id: '456',
      value: 'v2'
    }
  ];

  let fixture: ComponentFixture<WriteCollectionFieldComponent>;
  let component: WriteCollectionFieldComponent;
  let de: DebugElement;
  let formValidatorService: any;
  let dialog: any;
  let dialogRef: any;
  let profileNotifier: any;
  let caseField: CaseField;
  let formGroup: FormGroup;
  let collectionCreateCheckerService: CollectionCreateCheckerService;

  beforeEach(waitForAsync(() => {
    formValidatorService = createSpyObj<FormValidatorsService>('formValidatorService', ['addValidators']);
    dialogRef = createSpyObj<MatDialogRef<RemoveDialogComponent>>('MatDialogRef', ['afterClosed']);
    dialogRef.afterClosed.and.returnValue(of());
    dialog = createSpyObj<MatDialog>('MatDialog', ['open']);
    dialog.open.and.returnValue(dialogRef);
    caseField = (({
      id: FIELD_ID,
      label: 'X',
      field_type: SIMPLE_FIELD_TYPE,
      display_context: 'OPTIONAL',
      value: collectionValues,
      acls: [
        {
          role: 'caseworker-divorce',
          create: false,
          read: true,
          update: USER_HAS_UPDATE_ROLE,
          delete: false
        }
      ]
    }) as CaseField);
    formGroup = new FormGroup({
      field1: new FormControl()
    });

    profileNotifier = new ProfileNotifier();
    profileNotifier.profile = new BehaviorSubject(createAProfile()).asObservable();

    collectionCreateCheckerService = new CollectionCreateCheckerService();

    TestBed
      .configureTestingModule({
        imports: [
          ReactiveFormsModule,
          PaletteUtilsModule,
          fieldWriteComponent,
          fieldReadComponent
        ],
        declarations: [
          WriteCollectionFieldComponent,
          MockRpxTranslatePipe,
          MockFieldLabelPipe
        ],
        providers: [
          { provide: FormValidatorsService, useValue: formValidatorService },
          { provide: MatDialog, useValue: dialog },
          { provide: ProfileNotifier, useValue: profileNotifier },
          { provide: CollectionCreateCheckerService, useValue: collectionCreateCheckerService },
          RemoveDialogComponent
        ]
      })
      .compileComponents();

    fixture = TestBed.createComponent(WriteCollectionFieldComponent);
    component = fixture.componentInstance;
    component.caseField = caseField;
    component.caseFields = [caseField];
    component.formGroup = formGroup;
    component.ngOnInit();
    de = fixture.debugElement;
    fixture.detectChanges();
  }));

  it('should change the displayContext to READONLY when user does not have update right', () => {
    const collectionItem = collectionValues[0];

    const updatedCaseField = component.buildCaseField(collectionItem, 0);

    expect(updatedCaseField.display_context).toEqual('READONLY');
  });
});

describe('WriteCollectionFieldComponent remove component from collection', () => {
  let fixture: ComponentFixture<WriteCollectionFieldComponent>;
  let component: WriteCollectionFieldComponent;
  let de: DebugElement;
  let formValidatorService: any;
  let dialog: any;
  let dialogRef: any;
  let profileNotifier: any;
  let caseField: CaseField;
  let formGroup: FormGroup;
  let collectionCreateCheckerService: CollectionCreateCheckerService;

  beforeEach(waitForAsync(() => {
    formValidatorService = createSpyObj<FormValidatorsService>('formValidatorService', ['addValidators']);
    dialogRef = createSpyObj<MatDialogRef<RemoveDialogComponent>>('MatDialogRef', ['afterClosed']);
    dialogRef.afterClosed.and.returnValue(of());
    dialog = createSpyObj<MatDialog>('MatDialog', ['open']);
    dialog.open.and.returnValue(dialogRef);
    caseField = (({
      id: FIELD_ID,
      label: 'X',
      field_type: COMPLEX_FIELD_TYPE,
      display_context: 'OPTIONAL',
      display_context_parameter: '#COLLECTION(allowInsert)',
      value: VALUES.slice(0),
      acls: [
        {
          role: 'caseworker-divorce',
          create: true,
          read: true,
          update: true,
          delete: true
        }
      ]
    }) as CaseField);
    formGroup = new FormGroup({
      field1: new FormControl()
    });

    profileNotifier = new ProfileNotifier();
    profileNotifier.profile = new BehaviorSubject(createAProfile()).asObservable();

    collectionCreateCheckerService = new CollectionCreateCheckerService();

    TestBed
      .configureTestingModule({
        imports: [
          ReactiveFormsModule,
          PaletteUtilsModule,
          fieldWriteComponent,
          fieldReadComponent
        ],
        declarations: [
          WriteCollectionFieldComponent,
          MockRpxTranslatePipe,
          MockFieldLabelPipe
        ],
        providers: [
          { provide: FormValidatorsService, useValue: formValidatorService },
          { provide: MatDialog, useValue: dialog },
          { provide: ProfileNotifier, useValue: profileNotifier },
          { provide: CollectionCreateCheckerService, useValue: collectionCreateCheckerService },
          RemoveDialogComponent
        ]
      })
      .compileComponents();

    fixture = TestBed.createComponent(WriteCollectionFieldComponent);
    component = fixture.componentInstance;
    component.caseField = caseField;
    component.caseFields = [caseField];
    component.formGroup = formGroup;
    component.ngOnInit();
    de = fixture.debugElement;
    fixture.detectChanges();
  }));

  it('should remove item from collection when remove button is clicked and update the index', () => {
    const tempCaseField = ({
      ...caseField,
      display_context_parameter: '#COLLECTION(allowInsert,allowDelete)'
    }) as CaseField;
    component.caseField = tempCaseField;
    component.caseFields = [tempCaseField];
    fixture.detectChanges();
    // Confirm removal through mock dialog
    dialogRef.afterClosed.and.returnValue(of('Remove'));

    const removeButtons = de.queryAll($REMOVE_BUTTONS);

    const removeFirstButton = removeButtons[0];
    removeFirstButton.nativeElement.click();
    fixture.detectChanges();

    const writeFields = de.queryAll($WRITE_FIELDS);
    expect(writeFields.length).toBe(VALUES.length - 1);
    expect(component.formArray.controls.length).toBe(1);
    expect(component.formArray['component'].collItems[0].index).toEqual(0);
    expect(component.formArray['component'].collItems[0].caseField.id).toEqual('0');
    expect(component.formArray['component'].collItems[0].prefix).toEqual('Values_0_');
  });
});

describe('WriteCollectionFieldComponent', () => {
  let fixture: ComponentFixture<WriteCollectionFieldComponent>;
  let component: WriteCollectionFieldComponent;
  let de: DebugElement;
  let formValidatorService: any;
  let dialog: any;
  let dialogRef: any;
  let profileNotifier: any;
  let caseField: CaseField;
  let formGroup: FormGroup;
  let collectionCreateCheckerService: CollectionCreateCheckerService;

  beforeEach(waitForAsync(() => {
    formValidatorService = createSpyObj<FormValidatorsService>('formValidatorService', ['addValidators']);
    dialogRef = createSpyObj<MatDialogRef<RemoveDialogComponent>>('MatDialogRef', ['afterClosed']);
    dialogRef.afterClosed.and.returnValue(of());
    dialog = createSpyObj<MatDialog>('MatDialog', ['open']);
    dialog.open.and.returnValue(dialogRef);
    caseField = (({
      id: FIELD_ID,
      label: 'X',
      field_type: DYNAMIC_FIELD_TYPE,
      display_context: 'OPTIONAL',
      display_context_parameter: '#COLLECTION(allowInsert)',
      value: VALUES.slice(0),
      acls: [
        {
          role: 'caseworker-divorce',
          create: true,
          read: true,
          update: true,
          delete: true
        }
      ]
    }) as CaseField);
    formGroup = new FormGroup({
      field1: new FormControl()
    });

    profileNotifier = new ProfileNotifier();
    profileNotifier.profile = new BehaviorSubject(createAProfile()).asObservable();

    collectionCreateCheckerService = new CollectionCreateCheckerService();

    TestBed
      .configureTestingModule({
        imports: [
          ReactiveFormsModule,
          PaletteUtilsModule,
          fieldWriteComponent,
          fieldReadComponent
        ],
        declarations: [
          WriteCollectionFieldComponent,
          MockRpxTranslatePipe,
          MockFieldLabelPipe
        ],
        providers: [
          { provide: FormValidatorsService, useValue: formValidatorService },
          { provide: MatDialog, useValue: dialog },
          { provide: ProfileNotifier, useValue: profileNotifier },
          { provide: CollectionCreateCheckerService, useValue: collectionCreateCheckerService },
          RemoveDialogComponent
        ]
      })
      .compileComponents();

    fixture = TestBed.createComponent(WriteCollectionFieldComponent);
    component = fixture.componentInstance;
    component.caseField = caseField;
    component.caseFields = [caseField];
    component.formGroup = formGroup;
    component.ngOnInit();
    de = fixture.debugElement;
    fixture.detectChanges();
  }));

  afterEach(() => {
    fixture.destroy();
  });


  it('should add dynamic item to collection when add button is clicked', () => {
    const addButton = de.query($ADD_BUTTON_TOP);

    addButton.nativeElement.click();
    fixture.detectChanges();

    const writeFields = de.queryAll($WRITE_FIELDS);

    expect(writeFields.length).toEqual(3);

    const addedField = writeFields[2].componentInstance;

    expect(addedField.caseField.field_type instanceof FieldType).toBeTruthy();
  });
});


describe('WriteCollectionFieldComponent', () => {
  let fixture: ComponentFixture<WriteCollectionFieldComponent>;
  let component: WriteCollectionFieldComponent;
  let de: DebugElement;
  let formValidatorService: any;
  let dialog: any;
  let dialogRef: any;
  let profileNotifier: any;
  let caseField: CaseField;
  let formGroup: FormGroup;
  let collectionCreateCheckerService: CollectionCreateCheckerService;

  beforeEach(waitForAsync(() => {
    formValidatorService = createSpyObj<FormValidatorsService>('formValidatorService', ['addValidators']);
    dialogRef = createSpyObj<MatDialogRef<RemoveDialogComponent>>('MatDialogRef', ['afterClosed']);
    dialogRef.afterClosed.and.returnValue(of());
    dialog = createSpyObj<MatDialog>('MatDialog', ['open']);
    dialog.open.and.returnValue(dialogRef);
    caseField = (({
      id: FIELD_ID,
      label: 'X',
      field_type: DYNAMIC_FIELD_TYPE,
      display_context: 'OPTIONAL',
      display_context_parameter: '#COLLECTION(allowInsert)',
      value: VALUES.slice(0),
      acls: [
        {
          role: 'caseworker-divorce',
          create: true,
          read: true,
          update: true,
          delete: true
        }
      ]
    }) as CaseField);
    formGroup = new FormGroup({
      field1: new FormControl()
    });

    profileNotifier = new ProfileNotifier();
    profileNotifier.profile = new BehaviorSubject(createAProfile()).asObservable();

    collectionCreateCheckerService = new CollectionCreateCheckerService();

    TestBed
      .configureTestingModule({
        imports: [
          ReactiveFormsModule,
          PaletteUtilsModule,
          fieldWriteComponent,
          fieldReadComponent
        ],
        declarations: [
          WriteCollectionFieldComponent,
          MockRpxTranslatePipe,
          MockFieldLabelPipe
        ],
        providers: [
          { provide: FormValidatorsService, useValue: formValidatorService },
          { provide: MatDialog, useValue: dialog },
          { provide: ProfileNotifier, useValue: profileNotifier },
          { provide: CollectionCreateCheckerService, useValue: collectionCreateCheckerService },
          RemoveDialogComponent
        ]
      })
      .compileComponents();

    fixture = TestBed.createComponent(WriteCollectionFieldComponent);
    component = fixture.componentInstance;
    component.caseField = caseField;
    component.caseFields = [caseField];
    component.formGroup = formGroup;
    component.ngOnInit();
    de = fixture.debugElement;
    fixture.detectChanges();
  }));

  afterEach(() => {
    fixture.destroy();
  });


  it('should add dynamic item to collection when add button is clicked', () => {
    const addButton = de.query($ADD_BUTTON_TOP);
    component.caseField = ({ ...component.caseField, field_type: {
        id: 'Text',
        type: 'Collection',
        collection_field_type: { id: 'Text', type: 'Text' }
      } as FieldType } as CaseField);
    component.caseFields = [{ ...component.caseField } as CaseField];
    addButton.nativeElement.click();
    fixture.detectChanges();

    const writeFields = de.queryAll($WRITE_FIELDS);

    expect(writeFields.length).toEqual(3);
  });
});
