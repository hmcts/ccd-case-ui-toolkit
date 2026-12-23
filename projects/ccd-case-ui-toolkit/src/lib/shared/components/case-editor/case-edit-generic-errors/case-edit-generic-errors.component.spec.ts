import { SimpleChange } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { HttpError } from '../../../domain';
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

  describe('field error links', () => {
    let fixture: ComponentFixture<CaseEditGenericErrorsComponent>;
    let component: CaseEditGenericErrorsComponent;
    let field: HTMLElement;

    function el(tag: string, id: string, children: HTMLElement[] = []): HTMLElement {
      const element = document.createElement(tag);
      element.id = id;
      children.forEach((child) => element.appendChild(child));
      return element;
    }

    function renderError(fieldErrors: { id: string; message: string }[]): void {
      const error = {
        status: 422,
        message: 'Case data validation failed',
        details: { field_errors: fieldErrors }
      } as unknown as HttpError;
      component.error = error;
      component.ngOnChanges({ error: new SimpleChange(null, error, true) });
      fixture.detectChanges();
    }

    beforeEach(() => {
      TestBed.configureTestingModule({ declarations: [CaseEditGenericErrorsComponent] });
      fixture = TestBed.createComponent(CaseEditGenericErrorsComponent);
      component = fixture.componentInstance;
    });

    afterEach(() => field?.remove());

    it('should link a field error to its field and move focus to the first control on activation', () => {
      field = el('div', 'dateOfBirth', [el('input', 'dateOfBirth-day'), el('input', 'dateOfBirth-month')]);
      document.body.appendChild(field);
      renderError([{ id: 'dateOfBirth', message: 'Date or Time entered is not valid' }]);

      const link: HTMLAnchorElement = fixture.debugElement.query(By.css('.govuk-error-summary__list a')).nativeElement;
      expect(link.getAttribute('href')).toBe('#dateOfBirth');

      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      link.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(document.activeElement?.id).toBe('dateOfBirth-day');
    });

    it('should resolve a nested CCD error path to the rendered field id', () => {
      field = el('input', 'applicant_firstName');
      document.body.appendChild(field);
      renderError([{ id: 'applicant.firstName', message: 'First name is not valid' }]);

      const link: HTMLAnchorElement = fixture.debugElement.query(By.css('.govuk-error-summary__list a')).nativeElement;
      link.click();
      expect(document.activeElement?.id).toBe('applicant_firstName');
    });

    it('should show a field error as text when its field is not on the page', () => {
      renderError([{ id: 'notOnPage', message: 'Something is wrong' }]);

      expect(fixture.debugElement.query(By.css('.govuk-error-summary__list a'))).toBeNull();
      expect(fixture.nativeElement.textContent).toContain('Something is wrong');
    });

    it('should move focus to the summary once it has rendered', fakeAsync(() => {
      renderError([]);
      tick();

      expect(document.activeElement).toBe(fixture.debugElement.query(By.css('.govuk-error-summary')).nativeElement);
    }));
  });
});
