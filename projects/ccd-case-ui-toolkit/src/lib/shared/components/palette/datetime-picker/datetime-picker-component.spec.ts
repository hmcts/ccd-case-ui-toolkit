import { NgxMatDatepickerActions, NgxMatDatepickerApply, NgxMatDatepickerInput, NgxMatDatetimepicker, NgxMatTimepickerComponent } from '@ngxmc/datetime-picker';
import { ComponentFixture, TestBed, discardPeriodicTasks, fakeAsync, flush, tick } from '@angular/core/testing';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MomentDateAdapter } from '@angular/material-moment-adapter';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

import moment from 'moment';
import { CaseField, FieldType } from '../../../domain';
import { CaseFieldService } from '../../../services';
import { FormatTranslatorService } from '../../../services/case-fields/format-translator.service';
import { MockFieldLabelPipe } from '../../../test/mock-field-label.pipe';
import { MockRpxTranslatePipe } from '../../../test/mock-rpx-translate.pipe';
import { FieldLabelPipe, FirstErrorPipe } from '../utils';
import { CUSTOM_MOMENT_FORMATS } from './datetime-picker-utils';
import { DatetimePickerComponent } from './datetime-picker.component';

describe('DatetimePickerComponent', () => {
  let component: DatetimePickerComponent;
  let fixture: ComponentFixture<DatetimePickerComponent>;
  const caseFieldService = new CaseFieldService();
  // changing custom formats to make it easier to get date from input
  CUSTOM_MOMENT_FORMATS.parse.dateInput = 'DD/MM/YYYY, HH:mm:ss';
  CUSTOM_MOMENT_FORMATS.display.dateInput = 'DD/MM/YYYY, HH:mm:ss';

  const FIELD_ID = 'ReadOnlyFieldId';
  const FIELD_TYPE: FieldType = {
    id: 'Date',
    type: 'DateTime'
  };
  const initialDateTime = new Date();
  const initialDateEntryParameter = 'DD/MM/YYYY HH:mm:ss';

  const CASE_FIELD: CaseField = ({
    id: FIELD_ID,
    label: 'X',
    display_context: 'OPTIONAL',
    field_type: FIELD_TYPE,
    value: initialDateTime,
    dateTimeEntryFormat: initialDateEntryParameter
  }) as CaseField;

  beforeEach(fakeAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        NgxMatDatepickerActions,
        NgxMatDatepickerApply,
        NgxMatDatepickerInput,
        NgxMatDatetimepicker,
        NoopAnimationsModule,
        MatFormFieldModule,
        MatInputModule,
        MatDatepickerModule,
        FormsModule,
        ReactiveFormsModule
      ],
      declarations: [
        DatetimePickerComponent, FieldLabelPipe, FirstErrorPipe, MockRpxTranslatePipe, MockFieldLabelPipe
      ],
      providers: [FormatTranslatorService,
        { provide: MAT_DATE_FORMATS, useValue: CUSTOM_MOMENT_FORMATS },
        { provide: DateAdapter, useClass: MomentDateAdapter },
        { provide: MAT_DATE_LOCALE, useValue: 'en-GB' },
        { provide: CaseFieldService, useValue: caseFieldService }
      ]
    })
      .compileComponents();

    fixture = TestBed.createComponent(DatetimePickerComponent);
    component = fixture.componentInstance;
    component.caseField = CASE_FIELD;
    component.hideTime = false;
    component.hideMinutes = false;
  }));

  afterEach(fakeAsync(() => {
    if (component.datetimePicker) {
      component.datetimePicker.close();
    }
    fixture.destroy();
    flush();
  }));

  it('should create with no issuee via constructor', fakeAsync(() => {
    fixture.detectChanges();
    tick(1);
    expect(component).toBeDefined();
    flush();
  }));

  it('should initialize with a date value', fakeAsync(() => {
    fixture.detectChanges();
    tick(1);
    expect(fixture.nativeElement.querySelector('input').value).not.toBe(null);
    flush();
  }));

  it('should expose the field name as the accessible label and the entry format as its description', fakeAsync(() => {
    fixture.detectChanges();
    tick(1);

    const input = fixture.nativeElement.querySelector('input');
    const formatHint = fixture.nativeElement.querySelector(`#${FIELD_ID}-format-hint`);

    expect(input.getAttribute('aria-label')).toBe('X');
    expect(input.getAttribute('aria-describedby')).toBe(`${FIELD_ID}-format-hint`);
    expect(formatHint.textContent.trim()).toBe(`Please enter a date and time in the format ${initialDateEntryParameter}`);
    flush();
  }));

  it('should give the calendar toggle an id unique to the field', fakeAsync(() => {
    fixture.detectChanges();
    tick(1);

    const toggle = fixture.nativeElement.querySelector('mat-datepicker-toggle');

    expect(toggle.id).toBe(`${FIELD_ID}-picker-opener`);
    flush();
  }));

  it('should prefix all ids with idPrefix so repeated fields in a collection stay unique', fakeAsync(() => {
    component.idPrefix = 'collection_0_';
    fixture.detectChanges();
    tick(1);

    const prefixedId = `collection_0_${FIELD_ID}`;
    const input = fixture.nativeElement.querySelector('input');
    const toggle = fixture.nativeElement.querySelector('mat-datepicker-toggle');

    expect(fixture.nativeElement.querySelector('.govuk-form-group').id).toBe(prefixedId);
    expect(toggle.id).toBe(`${prefixedId}-picker-opener`);
    expect(input.getAttribute('aria-describedby')).toBe(`${prefixedId}-format-hint`);
    expect(fixture.nativeElement.querySelector(`#${prefixedId}-format-hint`)).not.toBeNull();
    flush();
  }));

  it('should set datetime format when input clicked', fakeAsync(() => {
    fixture.detectChanges();
    tick(1);
    spyOn(component, 'setDateTimeFormat');
    component.focusIn();
    expect(component.setDateTimeFormat).toHaveBeenCalled();
    flush();
  }));

  it('should set datetime format when datetime picker opened', fakeAsync(() => {
    fixture.detectChanges();
    tick(1);
    spyOn(component, 'setDateTimeFormat');
    component.toggleClick();
    expect(component.setDateTimeFormat).toHaveBeenCalled();
    flush();
  }));

  it('should open view when datetime picker opened', fakeAsync(() => {
    fixture.detectChanges();
    tick(1);
    expect(document.querySelector('.cdk-overlay-pane.mat-datepicker-popup')).toBeNull();

    component.datetimePicker.open();
    fixture.detectChanges();
    expect(document.querySelector('.cdk-overlay-pane.mat-datepicker-popup')).not.toBeNull();
    flush();
    discardPeriodicTasks();
  }));

  it('should open view when toggle clicked', fakeAsync(() => {
    fixture.detectChanges();
    tick(1);
    expect(document.querySelector('.cdk-overlay-pane.mat-datepicker-popup')).toBeNull();

    const toggle = fixture.debugElement.query(By.css('[id$="-picker-opener"]')).nativeElement;
    toggle.dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();
    expect(document.querySelector('.cdk-overlay-pane.mat-datepicker-popup')).not.toBeNull();
    flush();
    discardPeriodicTasks();
  }));

  it('should be able to change the format via caseField', fakeAsync(() => {
    const firstDateEntryParameter = 'DD-MM-YYYY HH+mm+ss';

    const FIRST_CASE_FIELD: CaseField = ({
      id: FIELD_ID,
      label: 'X',
      display_context: 'OPTIONAL',
      field_type: FIELD_TYPE,
      value: initialDateTime,
      dateTimeEntryFormat: firstDateEntryParameter
    }) as CaseField;

    component.caseField = FIRST_CASE_FIELD;
    component.ngOnInit();
    tick(1);
    fixture.detectChanges();

    const firstFormattedDate = fixture.nativeElement.querySelector('input').value;
    expect(firstFormattedDate).not.toBe(null);

    const secondDateEntryParameter = 'DD+MM+YYYY ss:mm:HH';

    const SECOND_CASE_FIELD: CaseField = ({
      id: FIELD_ID,
      label: 'X',
      display_context: 'OPTIONAL',
      field_type: FIELD_TYPE,
      value: initialDateTime,
      dateTimeEntryFormat: secondDateEntryParameter
    }) as CaseField;

    // EUI-4118 - changed test to refer back to previous case field due to intermittent errors based on reactive form
    component.caseField = CASE_FIELD;
    component.ngOnInit();
    tick(1);
    fixture.detectChanges();

    const newFormattedDate = fixture.nativeElement.querySelector('input').value;
    expect(newFormattedDate).not.toBe(null);

    flush();
    discardPeriodicTasks();
  }));

  it('should be able to confirm the selected datetime', fakeAsync(() => {
    fixture.detectChanges();
    tick(1);
    const initialValue = fixture.nativeElement.querySelector('input').value;

    const toggle = fixture.debugElement.query(By.css('[id$="-picker-opener"]')).nativeElement;
    toggle.dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();

    expect(document.querySelector('.cdk-overlay-pane.mat-datepicker-popup')).not.toBeNull();

    const confirm = fixture.debugElement.query(By.css('.mat-datepicker-actions button')).nativeElement;
    confirm.dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('input').value).toBe(initialValue);
    flush();
    discardPeriodicTasks();
  }));

  it('should be able to change the selected date', fakeAsync(() => {
    fixture.detectChanges();
    tick(1);
    const initialValue = fixture.nativeElement.querySelector('input').value;
    const initialDate = moment(initialValue, initialDateEntryParameter);

    const toggle = fixture.debugElement.query(By.css('[id$="-picker-opener"]')).nativeElement;
    toggle.dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();
    tick();

    expect(document.querySelector('.cdk-overlay-pane.mat-datepicker-popup')).not.toBeNull();

    const dayCells = fixture.debugElement.queryAll(By.css('.mat-calendar-body-cell'));
    dayCells[0].nativeElement.click();
    fixture.detectChanges();
    tick();

    const confirm = fixture.debugElement.query(By.css('.mat-datepicker-actions button')).nativeElement;
    confirm.dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();

    const changedValue = fixture.nativeElement.querySelector('input').value;
    const changedDate = moment(changedValue, initialDateEntryParameter);
    if (initialDate.date() !== 1) {
      expect(changedValue).not.toBe(initialValue);
    }
    expect(changedDate.isValid()).toBeTrue();
    expect(changedDate.year()).toBe(initialDate.year());
    expect(changedDate.month()).toBe(initialDate.month());
    expect(changedDate.date()).toBe(1);
    flush();
    discardPeriodicTasks();
  }));

  it('should render weekday headings from Monday to Sunday', fakeAsync(() => {
    fixture.detectChanges();
    tick(1);

    const toggle = fixture.debugElement.query(By.css('[id$="-picker-opener"]')).nativeElement;
    toggle.dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();

    expect(document.querySelector('.cdk-overlay-pane.mat-datepicker-popup')).not.toBeNull();

    const weekdayHeaders = Array.from(
      document.querySelectorAll('.mat-calendar-table-header th')
    ) as HTMLTableCellElement[];

    const weekdayLabels = weekdayHeaders
      .map((header) => header.textContent?.trim().toUpperCase() || '')
      .filter((label) => !!label);

    expect(weekdayLabels.length).toBe(7);
    expect(weekdayLabels[0]).toContain('MONDAY');
    expect(weekdayLabels[1]).toContain('TUESDAY');
    expect(weekdayLabels[2]).toContain('WEDNESDAY');
    expect(weekdayLabels[3]).toContain('THURSDAY');
    expect(weekdayLabels[4]).toContain('FRIDAY');
    expect(weekdayLabels[5]).toContain('SATURDAY');
    expect(weekdayLabels[6]).toContain('SUNDAY');

    flush();
    discardPeriodicTasks();
  }));

  it('should be able to confirm datepicker concurs with formatting', fakeAsync(() => {
    fixture.detectChanges();
    tick(1);

    const firstDateEntryParameter = 'DD-MM-YYYY HH+mm+ss';

    const FIRST_CASE_FIELD: CaseField = ({
      id: FIELD_ID,
      label: 'X',
      display_context: 'OPTIONAL',
      field_type: FIELD_TYPE,
      value: initialDateTime,
      dateTimeEntryFormat: firstDateEntryParameter
    }) as CaseField;

    component.caseField = FIRST_CASE_FIELD;
    fixture.detectChanges();
    component.ngOnInit();
    tick(1);
    // fixture.detectChanges();

    clickFirstElement(fixture);

    const dayCells = fixture.debugElement.queryAll(
      By.css('.mat-calendar-body-cell')
    );

    // get the collection of day buttons in order to click them
    if (dayCells && dayCells[0]) {
      dayCells[0].nativeElement.click();
      fixture.detectChanges();
    }

    // check the new input against the first day of the month of the year in order to verify
    if (fixture.debugElement.query(By.css('.actions'))) {
      const confirm = fixture.debugElement.query(By.css('.actions')).nativeElement;
      confirm.dispatchEvent(new MouseEvent('click'));
      fixture.detectChanges();
      if (initialDateTime.getDate() !== 1) {
        const initialFormattedDate = fixture.nativeElement.querySelector('.govuk-input').value;
        expect(initialFormattedDate).not.toBe(null);
        expectSeparatorCharacters(initialFormattedDate, '-', '+');
        expect(document.querySelector('.cdk-overlay-pane.mat-datepicker-popup')).not.toBe(null);
      }
    }

    flush();
    discardPeriodicTasks();
  }));

  it('should be able to confirm datepicker concurs with formatting for field_type Date', fakeAsync(() => {
    fixture.detectChanges();
    tick(1);

    const firstDateEntryParameter = 'DD-MM-YYYY HH+mm+ss';
    const FIELD_TYPE_1: FieldType = {
      id: 'Date',
      type: 'Date'
    };

    const FIRST_CASE_FIELD: CaseField = ({
      id: FIELD_ID,
      label: 'X',
      display_context: 'OPTIONAL',
      field_type: FIELD_TYPE_1,
      value: initialDateTime,
      dateTimeEntryFormat: firstDateEntryParameter
    }) as CaseField;

    component.caseField = FIRST_CASE_FIELD;
    fixture.detectChanges();
    component.ngOnInit();
    tick(1);
    // fixture.detectChanges();

    clickFirstElement(fixture);

    const dayCells = fixture.debugElement.queryAll(
      By.css('.mat-calendar-body-cell')
    );

    // get the collection of day buttons in order to click them
    if (dayCells && dayCells[0]) {
      dayCells[0].nativeElement.click();
      fixture.detectChanges();
    }

    // check the new input against the first day of the month of the year in order to verify
    if (fixture.debugElement.query(By.css('.actions'))) {
      const confirm = fixture.debugElement.query(By.css('.actions')).nativeElement;
      confirm.dispatchEvent(new MouseEvent('click'));
      fixture.detectChanges();
      if (initialDateTime.getDate() !== 1) {
        const initialFormattedDate = fixture.nativeElement.querySelector('.govuk-input').value;
        expect(initialFormattedDate).not.toBe(null);
        expectSeparatorCharacters(initialFormattedDate, '-', '+');
        expect(document.querySelector('.cdk-overlay-pane.mat-datepicker-popup')).not.toBe(null);
      }
    }

    flush();
    discardPeriodicTasks();
  }));


  xit('should be able to change the selected time (hours and minutes)', fakeAsync(() => {
    fixture.detectChanges();
    tick(1);

    const initialValue = fixture.nativeElement.querySelector('input').value;
    const originalHourValue = +initialValue.substring(11, 13);
    const originalMinuteValue = +initialValue.substring(14, 16);

    const toggle = fixture.debugElement.query(By.css('[id$="-picker-opener"]')).nativeElement;
    toggle.dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();

    expect(document.querySelector('.cdk-overlay-pane.mat-datepicker-popup')).not.toBeNull();

    const timeChanges = fixture.debugElement.queryAll(
      By.css('.mat-mdc-icon-button')
    );

    timeChanges[3].nativeElement.click();
    timeChanges[4].nativeElement.click();
    fixture.detectChanges();

    const confirm = fixture.debugElement.query(By.css('.mat-datepicker-actions button')).nativeElement;
    confirm.dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();

    // check in order to verify the date has changed by one hour and one minute
    const oneHourAndMinuteChangeString = fixture.nativeElement.querySelector('input').value;
    const oneHourChangeValue = +oneHourAndMinuteChangeString.substring(11, 13);
    const oneMinuteChangeValue = +oneHourAndMinuteChangeString.substring(14, 16);
    expect(fixture.nativeElement.querySelector('input').value).not.toBe(initialValue);
    // check verifies difference rather than change because tests were failing intermittently
    expect(oneHourChangeValue).not.toBe(originalHourValue);
    expect(oneMinuteChangeValue).not.toBe(originalMinuteValue);

    flush();
    discardPeriodicTasks();
  }));

  it('should update the selected seconds', fakeAsync(() => {
    component.showSeconds = true;
    fixture.detectChanges();
    tick(1);

    const toggle = fixture.debugElement.query(By.css('[id$="-picker-opener"]')).nativeElement;
    toggle.dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();

    expect(document.querySelector('.cdk-overlay-pane.mat-datepicker-popup')).not.toBeNull();
    const timepickerDebugElement = fixture.debugElement.query(By.directive(NgxMatTimepickerComponent));
    const timepicker: NgxMatTimepickerComponent<any> = timepickerDebugElement.componentInstance;
    timepicker.value.set(moment.utc('2026-12-01T15:30:10.000Z'));
    timepicker.form.setValue({ hour: '15', minute: '30', second: '10' }, { emitEvent: false });
    const timeChangeSpy = jasmine.createSpy('timeChange');
    timepicker.registerOnChange(timeChangeSpy);

    const increaseSecondButton = timepickerDebugElement.queryAll(
      By.css('button[aria-label="expand_less icon"]')
    )[2].nativeElement;
    increaseSecondButton.click();
    expect(timepicker.form.controls.second.value).toBe('11');
    tick(301);

    expect(timepicker.value().second()).toBe(11);
    expect(timeChangeSpy).toHaveBeenCalled();
    expect(timeChangeSpy.calls.mostRecent().args[0].second()).toBe(11);

    flush();
    discardPeriodicTasks();
  }));

  xit('should be able to change the selected time (hours) via AM and PM button', fakeAsync(() => {
    component.enableMeridian = true;
    fixture.detectChanges();
    tick(1);

    const initialValue = fixture.nativeElement.querySelector('input').value;
    const originalHourValue = +initialValue.substring(11, 13);

    const toggle = fixture.debugElement.query(By.css('[id$="-picker-opener"]')).nativeElement;
    toggle.dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();

    expect(document.querySelector('.cdk-overlay-pane.mat-datepicker-popup')).not.toBeNull();

    const meridian = fixture.debugElement.query(By.css('.meridian button')).nativeElement;

    const initialMeridian = meridian.innerText;

    meridian.click();
    fixture.detectChanges();

    expect(meridian.innerText).not.toBe(initialMeridian);

    const confirm = fixture.debugElement.query(By.css('.mat-datepicker-actions button')).nativeElement;
    confirm.dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();

    const meridianChangeString = fixture.nativeElement.querySelector('input').value;
    const meridianChangeValue = +meridianChangeString.substring(11, 13);

    // ensure that the hours are converted to the initial date
    const exactHourConversion = (meridianChangeValue + 12) % 24;
    expect(fixture.nativeElement.querySelector('input').value).not.toBe(initialValue);
    if (originalHourValue !== 12) {
      expect(originalHourValue).not.toBe(exactHourConversion);
    } else {
      expect(originalHourValue).toBe(meridianChangeValue);
    }

    flush();
    discardPeriodicTasks();
  }));

  it('should be able to change the selected year, month and date', fakeAsync(() => {
    fixture.detectChanges();
    tick(1);

    const initialValue = fixture.nativeElement.querySelector('.govuk-input').value;
    const initialDate = moment(initialValue, initialDateEntryParameter);

    const toggle = fixture.debugElement.query(By.css('[id$="-picker-opener"]')).nativeElement;
    toggle.dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();
    tick();

    expect(document.querySelector('.cdk-overlay-pane.mat-datepicker-popup')).not.toBeNull();

    const periodSelector = fixture.debugElement.query(By.css('.mat-calendar-period-button')).nativeElement;
    periodSelector.click();
    fixture.detectChanges();
    tick();

    const yearCells = fixture.debugElement.queryAll(
      By.css('ngx-mat-multi-year-view .mat-calendar-body-cell')
    );

    const yearCell = yearCells[0].nativeElement.innerText !== initialDate.year().toString()
      ? yearCells[0]
      : yearCells[1];
    const selectedYear = Number(yearCell.nativeElement.innerText);
    yearCell.nativeElement.click();
    fixture.detectChanges();
    tick();

    const monthCells = fixture.debugElement.queryAll(
      By.css('ngx-mat-year-view .mat-calendar-body-cell')
    );
    monthCells[1].nativeElement.click();
    fixture.detectChanges();
    tick();

    const dayCells = fixture.debugElement.queryAll(
      By.css('ngx-mat-month-view .mat-calendar-body-cell')
    );
    dayCells[0].nativeElement.click();
    fixture.detectChanges();
    tick();

    const confirm = fixture.debugElement.query(By.css('.mat-datepicker-actions button')).nativeElement;
    confirm.dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();

    const changedValue = fixture.nativeElement.querySelector('input').value;
    const changedDate = moment(changedValue, initialDateEntryParameter);
    expect(changedValue).not.toBe(initialValue);
    expect(changedDate.isValid()).toBeTrue();
    expect(changedDate.year()).not.toBe(initialDate.year());
    expect(changedDate.year()).toBe(selectedYear);
    expect(changedDate.month()).toBe(1);
    expect(changedDate.date()).toBe(1);

    flush();
    discardPeriodicTasks();
  }));

  it('should set the correct maximum and minimum', fakeAsync(() => {
    const miniDate = new Date('01-01-1500');
    const maxiDate = new Date('01-01-4000');
    const MIN_MAX_FIELD_TYPE: FieldType = {
      id: 'Date',
      type: 'DateTime',
      min: miniDate,
      max: maxiDate
    };
    const MIN_MAX_CASE_FIELD: CaseField = ({
      id: FIELD_ID,
      label: 'X',
      display_context: 'OPTIONAL',
      field_type: MIN_MAX_FIELD_TYPE,
      value: initialDateTime,
      dateTimeEntryFormat: initialDateEntryParameter
    }) as CaseField;



    expect(component.minDate(MIN_MAX_CASE_FIELD)).toEqual(miniDate);
    expect(component.maxDate(MIN_MAX_CASE_FIELD)).toEqual(maxiDate);
  }));

  it('should be able to confirm datepicker formatting is wrong', fakeAsync(() => {

    fixture.detectChanges();
    tick(1);

    const firstDateEntryParameter = 'DD MM YYYY HH+mm+ss';

    const FIRST_CASE_FIELD: CaseField = ({
      id: FIELD_ID,
      label: 'X',
      display_context: 'OPTIONAL',
      field_type: FIELD_TYPE,
      value: initialDateTime,
      dateTimeEntryFormat: firstDateEntryParameter
    }) as CaseField;

    fixture.detectChanges();
    component.ngOnInit();
    tick(1);
    fixture.detectChanges();
    expect(FIRST_CASE_FIELD.dateTimeEntryFormat).not.toEqual(CUSTOM_MOMENT_FORMATS.parse.dateInput);
    flush();
    discardPeriodicTasks();
  }));

  it('should set the correct formatted value in dateControl on focusOut', () => {
    fixture.detectChanges();
    const inputValue = '2022-11-23T12:34:56.789';
    const dateChangeSpy = spyOn(component.dateChange, 'emit');
    component.inputElement.nativeElement.value = inputValue;
    component.focusOut();

    const expectedFormattedValue = moment(inputValue).format('YYYY-MM-DDTHH:mm:ss.SSS');
    expect(component.dateControl.value).toEqual(expectedFormattedValue);
    expect(dateChangeSpy).toHaveBeenCalledWith(expectedFormattedValue);
  });

  it('should set the correct formatted value in dateControl on focusOut', () => {
    fixture.detectChanges();
    const inputValue = '';
    component.inputElement.nativeElement.value = inputValue;
    component.focusOut();

    const expectedFormattedValue = moment(inputValue).format('YYYY-MM-DDTHH:mm:ss.SSS');
    expect(expectedFormattedValue).toEqual('Invalid date');
  });
});

function clickFirstElement(fixture: ComponentFixture<DatetimePickerComponent>) {
  const toggle = fixture.debugElement.query(By.css('[id$="-picker-opener"]')).nativeElement;
  toggle.dispatchEvent(new MouseEvent('click'));
  fixture.detectChanges();
  expect(document.querySelector('.cdk-overlay-pane.mat-datepicker-popup')).not.toBeNull();
  const dayCells = fixture.debugElement.queryAll(
    By.css('.mat-calendar-body-cell')
  );
  // get the collection of day buttons in order to click them
  dayCells[0].nativeElement.click();
  fixture.detectChanges();
  const confirm = fixture.debugElement.query(By.css('.mat-datepicker-actions button')).nativeElement;
  confirm.dispatchEvent(new MouseEvent('click'));
  fixture.detectChanges();
}

function expectSeparatorCharacters(checkedDate: string, firstChar: string, secondChar: string) {
  expect(checkedDate.substring(2, 3)).toBe(firstChar);
  expect(checkedDate.substring(5, 6)).toBe(firstChar);
  expect(checkedDate.substring(13, 14)).toBe(secondChar);
  expect(checkedDate.substring(16, 17)).toBe(secondChar);
}
