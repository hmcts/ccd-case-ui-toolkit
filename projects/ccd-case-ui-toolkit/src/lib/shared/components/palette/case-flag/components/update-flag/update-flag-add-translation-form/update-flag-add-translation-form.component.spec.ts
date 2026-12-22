import { DebugElement } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { MockRpxTranslatePipe } from '../../../../../../test/mock-rpx-translate.pipe';
import { FlagDetail, FlagDetailDisplayWithFormGroupPath } from '../../../domain';
import { CaseFlagFieldState, CaseFlagFormFields, UpdateFlagAddTranslationErrorMessage } from '../../../enums';
import { UpdateFlagAddTranslationFormComponent } from './update-flag-add-translation-form.component';

describe('UpdateFlagAddTranslationFormComponent', () => {
  let component: UpdateFlagAddTranslationFormComponent;
  let fixture: ComponentFixture<UpdateFlagAddTranslationFormComponent>;
  let otherDescriptionControl: DebugElement;
  let otherDescriptionWelshControl: DebugElement;
  let flagCommentsControl: DebugElement;
  let flagCommentsWelshControl: DebugElement;
  let flagUpdateCommentsControl: DebugElement;
  let flagUpdateCommentsWelshControl: DebugElement;
  let otherDescriptionTextarea: HTMLInputElement;
  let otherDescriptionWelshTextarea: HTMLInputElement;
  let flagCommentsTextarea: HTMLInputElement;
  let flagCommentsWelshTextarea: HTMLInputElement;
  let flagUpdateCommentsTextarea: HTMLInputElement;
  let flagUpdateCommentsWelshTextarea: HTMLInputElement;
  let textareaInput: string;
  const activeFlag = {
    name: 'Flag 1',
    otherDescription: 'A description',
    otherDescription_cy: 'A description (Welsh)',
    flagComment: 'First flag',
    flagComment_cy: 'First flag (Welsh)',
    flagUpdateComment_cy: 'Status change reason (Welsh)',
    dateTimeCreated: new Date(),
    path: [{id: null, value: 'Reasonable adjustment'}],
    hearingRelevant: false,
    flagCode: 'OT0001',
    status: 'Active'
  } as FlagDetail;
  const selectedFlag1 = {
    flagDetailDisplay: {
      partyName: 'Rose Bank',
      flagDetail: activeFlag,
    },
    pathToFlagsFormGroup: ''
  } as FlagDetailDisplayWithFormGroupPath;

  const nonOtherSelectedFlag = {
    flagDetailDisplay: {
      partyName: 'Rose Bank',
      flagDetail: {
        ...activeFlag,
        flagCode: 'FL1'
      },
    },
    pathToFlagsFormGroup: ''
  } as FlagDetailDisplayWithFormGroupPath;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ UpdateFlagAddTranslationFormComponent, MockRpxTranslatePipe],
      imports: [ ReactiveFormsModule ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(UpdateFlagAddTranslationFormComponent);
    component = fixture.componentInstance;
    component.formGroup = new FormGroup({
      selectedManageCaseLocation: new FormControl(selectedFlag1)
    });
    component.formGroup.addControl(CaseFlagFormFields.COMMENTS, new FormControl(''));
    component.formGroup.addControl(CaseFlagFormFields.UPDATE_COMMENT, new FormControl(''));
    // 200-character text input
    textareaInput = '0000000000' + '1111111111' + '2222222222' + '3333333333' + '4444444444' + '5555555555' + '6666666666' +
      '7777777777' + '8888888888' + '9999999999' + '0000000000' + '1111111111' + '2222222222' + '3333333333' + '4444444444' +
      '5555555555' + '6666666666' + '7777777777' + '8888888888' + '9999999999';
    component.selectedFlag = selectedFlag1;
    fixture.detectChanges();
    otherDescriptionControl = fixture.debugElement.query(By.css(`#${CaseFlagFormFields.OTHER_FLAG_DESCRIPTION}`));
    otherDescriptionWelshControl = fixture.debugElement.query(By.css(`#${CaseFlagFormFields.OTHER_FLAG_DESCRIPTION_WELSH}`));
    flagCommentsControl = fixture.debugElement.query(By.css(`#${CaseFlagFormFields.COMMENTS}`));
    flagCommentsWelshControl = fixture.debugElement.query(By.css(`#${CaseFlagFormFields.COMMENTS_WELSH}`));
    flagUpdateCommentsControl = fixture.debugElement.query(By.css(`#${CaseFlagFormFields.UPDATE_COMMENT}`));
    flagUpdateCommentsWelshControl = fixture.debugElement.query(By.css(`#${CaseFlagFormFields.UPDATE_COMMENT_WELSH}`));
    otherDescriptionTextarea = otherDescriptionControl.nativeElement;
    otherDescriptionWelshTextarea = otherDescriptionWelshControl.nativeElement;
    flagCommentsTextarea = flagCommentsControl.nativeElement;
    flagCommentsWelshTextarea = flagCommentsWelshControl.nativeElement;
    flagUpdateCommentsTextarea = flagUpdateCommentsControl.nativeElement;
    flagUpdateCommentsWelshTextarea = flagUpdateCommentsWelshControl.nativeElement;
  });

  it('should create component', () => {
    expect(component).toBeTruthy();
  });

  it('should return true for otherFlagType when selected flag code is OT0001', () => {
    component.selectedFlag = selectedFlag1;

    expect(component.otherFlagType).toBeTrue();
  });

  it('should return false for otherFlagType when selected flag code is not OT0001', () => {
    component.formGroup.get('selectedManageCaseLocation').setValue(nonOtherSelectedFlag);
    component.ngOnInit();

    expect(component.otherFlagType).toBeFalse();
  });

  it('should return false for otherFlagType when selected flag is undefined', () => {
    component.formGroup.get('selectedManageCaseLocation').setValue(undefined);
    component.ngOnInit();

    expect(component.otherFlagType).toBeFalse();
  });

  it('should add translation form controls if formGroup exists', () => {
    expect(component.formGroup.get(CaseFlagFormFields.OTHER_FLAG_DESCRIPTION)).toBeTruthy();
    expect(component.formGroup.get(CaseFlagFormFields.OTHER_FLAG_DESCRIPTION_WELSH)).toBeTruthy();
    expect(component.formGroup.get(CaseFlagFormFields.COMMENTS)).toBeTruthy();
    expect(component.formGroup.get(CaseFlagFormFields.COMMENTS_WELSH)).toBeTruthy();
    expect(component.formGroup.get(CaseFlagFormFields.UPDATE_COMMENT_WELSH)).toBeTruthy();
  });

  it('should pre-populate initial values for translation form controls if such values exist in the selected flag', () => {
    expect(component.formGroup.get(CaseFlagFormFields.OTHER_FLAG_DESCRIPTION).value).toEqual(
      selectedFlag1.flagDetailDisplay.flagDetail.otherDescription);
    expect(component.formGroup.get(CaseFlagFormFields.OTHER_FLAG_DESCRIPTION_WELSH).value).toEqual(
      selectedFlag1.flagDetailDisplay.flagDetail.otherDescription_cy);
    expect(component.formGroup.get(CaseFlagFormFields.COMMENTS_WELSH).value).toEqual(
      selectedFlag1.flagDetailDisplay.flagDetail.flagComment_cy);
    expect(component.formGroup.get(CaseFlagFormFields.UPDATE_COMMENT_WELSH).value).toEqual(
      selectedFlag1.flagDetailDisplay.flagDetail.flagUpdateComment_cy);
  });

  it('should have all six textareas based on names', () => {
    expect(otherDescriptionControl?.name).toEqual('textarea');
    expect(otherDescriptionWelshControl?.name).toEqual('textarea');
    expect(flagCommentsControl?.name).toEqual('textarea');
    expect(flagCommentsWelshControl?.name).toEqual('textarea');
    expect(flagUpdateCommentsControl?.name).toEqual('textarea');
    expect(flagUpdateCommentsWelshControl?.name).toEqual('textarea');
  });

  it('should show an error message on clicking "Next" for each textarea input exceeding a 200-character limit', () => {
    spyOn(component, 'onNext').and.callThrough();
    spyOn(component.caseFlagStateEmitter, 'emit');
    otherDescriptionTextarea.value = `${textareaInput}0`;
    otherDescriptionTextarea.dispatchEvent(new Event('input'));
    otherDescriptionWelshTextarea.value = `${textareaInput}0`;
    otherDescriptionWelshTextarea.dispatchEvent(new Event('input'));
    flagCommentsTextarea.value = `${textareaInput}0`;
    flagCommentsTextarea.dispatchEvent(new Event('input'));
    flagCommentsWelshTextarea.value = `${textareaInput}0`;
    flagCommentsWelshTextarea.dispatchEvent(new Event('input'));
    flagUpdateCommentsTextarea.value = `${textareaInput}0`;
    flagUpdateCommentsTextarea.dispatchEvent(new Event('input'));
    flagUpdateCommentsWelshTextarea.value = `${textareaInput}0`;
    flagUpdateCommentsWelshTextarea.dispatchEvent(new Event('input'));
    component.onNext();
    fixture.detectChanges();
    expect(component.onNext).toHaveBeenCalled();
    expect(component.caseFlagStateEmitter.emit).toHaveBeenCalledWith({
      currentCaseFlagFieldState: CaseFlagFieldState.FLAG_UPDATE_WELSH_TRANSLATION,
      errorMessages: component.errorMessages,
      selectedFlag: component.selectedFlag
    });
    expect(component.errorMessages[0]).toEqual({
      title: '',
      description: UpdateFlagAddTranslationErrorMessage.DESCRIPTION_CHAR_LIMIT_EXCEEDED,
      fieldId: CaseFlagFormFields.OTHER_FLAG_DESCRIPTION
    });
    expect(component.errorMessages[1]).toEqual({
      title: '',
      description: UpdateFlagAddTranslationErrorMessage.DESCRIPTION_CHAR_LIMIT_EXCEEDED,
      fieldId: CaseFlagFormFields.OTHER_FLAG_DESCRIPTION_WELSH
    });
    expect(component.errorMessages[2]).toEqual({
      title: '',
      description: UpdateFlagAddTranslationErrorMessage.COMMENTS_CHAR_LIMIT_EXCEEDED,
      fieldId: CaseFlagFormFields.COMMENTS
    });
    expect(component.errorMessages[3]).toEqual({
      title: '',
      description: UpdateFlagAddTranslationErrorMessage.COMMENTS_CHAR_LIMIT_EXCEEDED,
      fieldId: CaseFlagFormFields.COMMENTS_WELSH
    });
    expect(component.errorMessages[4]).toEqual({
      title: '',
      description: UpdateFlagAddTranslationErrorMessage.COMMENTS_CHAR_LIMIT_EXCEEDED,
      fieldId: CaseFlagFormFields.UPDATE_COMMENT
    });
    expect(component.errorMessages[5]).toEqual({
      title: '',
      description: UpdateFlagAddTranslationErrorMessage.COMMENTS_CHAR_LIMIT_EXCEEDED,
      fieldId: CaseFlagFormFields.UPDATE_COMMENT_WELSH
    });
    const errorMessageElements = fixture.debugElement.queryAll(By.css('.govuk-error-message'));
    expect(errorMessageElements[0].nativeElement.textContent).toContain(
      UpdateFlagAddTranslationErrorMessage.DESCRIPTION_CHAR_LIMIT_EXCEEDED);
    expect(errorMessageElements[1].nativeElement.textContent).toContain(
      UpdateFlagAddTranslationErrorMessage.DESCRIPTION_CHAR_LIMIT_EXCEEDED);
    expect(errorMessageElements[2].nativeElement.textContent).toContain(
      UpdateFlagAddTranslationErrorMessage.COMMENTS_CHAR_LIMIT_EXCEEDED);
    expect(errorMessageElements[3].nativeElement.textContent).toContain(
      UpdateFlagAddTranslationErrorMessage.COMMENTS_CHAR_LIMIT_EXCEEDED);
  });

  [
    { field: CaseFlagFormFields.UPDATE_COMMENT, errorId: 'add-translation-flag-status-change-reason-char-limit-error' },
    { field: CaseFlagFormFields.UPDATE_COMMENT_WELSH, errorId: 'add-translation-flag-status-change-reason-welsh-char-limit-error' },
    { field: CaseFlagFormFields.COMMENTS_WELSH, errorId: 'add-translation-flag-comments-welsh-char-limit-error' }
  ].forEach(({ field, errorId }) => {
    it(`should show only the inline error for ${field} when it exceeds 200 characters`, () => {
      component.formGroup.get(field).setValue(`${textareaInput}0`);
      component.onNext();
      fixture.detectChanges();

      const inlineErrors = fixture.debugElement.queryAll(By.css('.govuk-error-message'));
      expect(inlineErrors.map(error => error.nativeElement.id)).toEqual([errorId]);
      expect(inlineErrors[0]?.nativeElement.textContent).toContain(UpdateFlagAddTranslationErrorMessage.COMMENTS_CHAR_LIMIT_EXCEEDED);
    });
  });

  it('should not show an error message for any textarea input equalling a 200-character limit', () => {
    otherDescriptionTextarea.value = textareaInput;
    otherDescriptionTextarea.dispatchEvent(new Event('input'));
    otherDescriptionWelshTextarea.value = textareaInput;
    otherDescriptionWelshTextarea.dispatchEvent(new Event('input'));
    flagCommentsTextarea.value = textareaInput;
    flagCommentsTextarea.dispatchEvent(new Event('input'));
    flagCommentsWelshTextarea.value = textareaInput;
    flagCommentsWelshTextarea.dispatchEvent(new Event('input'));
    flagUpdateCommentsTextarea.value = textareaInput;
    flagUpdateCommentsTextarea.dispatchEvent(new Event('input'));
    flagUpdateCommentsWelshTextarea.value = textareaInput;
    flagUpdateCommentsWelshTextarea.dispatchEvent(new Event('input'));
    component.onNext();
    fixture.detectChanges();
    expect(component.errorMessages.length).toBe(0);
    const errorMessageElements = fixture.debugElement.queryAll(By.css('.govuk-error-message'));
    expect(errorMessageElements.length).toBe(0);
  });

  it('should not call super next method when errorMessages length is not 0', () => {
    spyOn(component, 'next').and.callThrough();
    spyOn(component, 'onNext');
    component.errorMessages = [{ title: 'string', description: 'string' }];
    component.next();
    expect(component.onNext).toHaveBeenCalled();
    expect(component.next).toHaveBeenCalledTimes(1);
  });
});
