import { CommonModule } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { HttpError } from '../../../domain';
import { MockRpxTranslatePipe } from '../../../test/mock-rpx-translate.pipe';
import { CaseEditGenericErrorsComponent } from './case-edit-generic-errors.component';

describe('CaseEditGenericErrorsComponent', () => {
  it('should initialize', () => {
    const component = new CaseEditGenericErrorsComponent();
    component.error = {
      timestamp: '2017-05-24T15:24:17.857+0000',
      status: 422,
      error: 'Unprocessable Entity',
      exception: 'uk.gov.hmcts.ccd.endpoint.exceptions.ValidationException',
      message: 'string is not a known event ID for the specified case type TestAddressBookCase',
      path: '/caseworkers/0/jurisdictions/TEST/case-types/TestAddressBookCase/cases'
    };

    expect(component).toBeTruthy();
  });

  it('should translate the heading without sending case-specific errors to the translation pipe', async () => {
    const translate = spyOn(MockRpxTranslatePipe.prototype, 'transform')
      .and.returnValue('Ni ellid creu’r digwyddiad');
    await TestBed.configureTestingModule({
      imports: [CommonModule],
      declarations: [CaseEditGenericErrorsComponent, MockRpxTranslatePipe]
    }).compileComponents();
    const fixture = TestBed.createComponent(CaseEditGenericErrorsComponent);
    const message = 'Http failure response for /cases/1234567890123456/events: 422 Unprocessable Entity';
    const fieldMessage = 'Invalid email address: applicant@example.com';
    fixture.componentInstance.error = Object.assign(new HttpError(), {
      message,
      details: { field_errors: [{ message: fieldMessage }] }
    });

    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('h3').textContent.trim()).toBe('Ni ellid creu’r digwyddiad');
    expect(element.querySelector('p').textContent.trim()).toBe(message);
    expect(element.querySelector('li').textContent.trim()).toBe(fieldMessage);
    expect(translate.calls.allArgs()).toEqual([['The event could not be created']]);
  });

  it('should translate character-limit wording and insert field labels and limits locally', async () => {
    const translate = spyOn(MockRpxTranslatePipe.prototype, 'transform').and.callFake((phrase: string) =>
      phrase === 'The event could not be created'
        ? 'Ni ellid creu’r digwyddiad'
        : 'Yn ‘%FIELD%’, rydych wedi rhoi mwy na’r uchafswm o nodau (%LIMIT%)');
    await TestBed.configureTestingModule({
      imports: [CommonModule],
      declarations: [CaseEditGenericErrorsComponent, MockRpxTranslatePipe]
    }).compileComponents();
    const fixture = TestBed.createComponent(CaseEditGenericErrorsComponent);
    fixture.componentInstance.error = Object.assign(new HttpError(), {
      message: 'In ‘No grounds’, you have entered more than the maximum number of characters (500)',
      details: {
        field_errors: [{
          message: 'In ‘applicant@example.com’, you have entered more than the maximum number of characters (100)'
        }]
      }
    });

    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('p').textContent.trim())
      .toBe('Yn ‘No grounds’, rydych wedi rhoi mwy na’r uchafswm o nodau (500)');
    expect(element.querySelector('li').textContent.trim())
      .toBe('Yn ‘applicant@example.com’, rydych wedi rhoi mwy na’r uchafswm o nodau (100)');
    expect(translate.calls.allArgs()).toEqual([
      ['The event could not be created'],
      [fixture.componentInstance.characterLimitPhrase],
      [fixture.componentInstance.characterLimitPhrase]
    ]);
  });

  it('should leave unrecognised validation messages local', () => {
    const component = new CaseEditGenericErrorsComponent();
    expect(component.getCharacterLimitError('Invalid value: applicant@example.com')).toBeNull();
    expect(component.getCharacterLimitError(null)).toBeNull();
    expect(component.getCharacterLimitError(
      'In ‘No grounds’, you have entered more than the maximum number of characters (500) extra case details'
    )).toBeNull();
  });
});
