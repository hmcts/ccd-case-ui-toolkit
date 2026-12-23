import { Component } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';

import { ErrorMessage } from '../../domain';
import { MockRpxTranslatePipe } from '../../test/mock-rpx-translate.pipe';
import { ErrorMessageComponent } from './error-message.component';

@Component({
  template: `
    <exui-error-message [error]="error"></exui-error-message>
    <input id="reason-0" type="text" />
  `,
  standalone: false
})
class HostComponent {
  public error: ErrorMessage;
}

describe('ErrorMessageComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const summary = (): HTMLElement => fixture.nativeElement.querySelector('.govuk-error-summary');
  const showError = (): void => {
    host.error = { title: 'There is a problem', description: 'Select a reason', fieldId: 'reason-0' };
    fixture.detectChanges();
    tick();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [HostComponent, ErrorMessageComponent, MockRpxTranslatePipe]
    });
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.nativeElement.remove();
  });

  it('does not render a summary without an error', () => {
    expect(summary()).toBeNull();
  });

  it('moves focus to the error summary when an error is shown', fakeAsync(() => {
    showError();

    expect(document.activeElement).toBe(summary());
  }));

  it('moves focus back to the summary on each new submission error', fakeAsync(() => {
    showError();
    (fixture.nativeElement.querySelector('#reason-0') as HTMLElement).focus();

    showError();

    expect(document.activeElement).toBe(summary());
  }));

  it('moves focus to the invalid field without navigating when the summary link is activated', fakeAsync(() => {
    showError();
    const link: HTMLAnchorElement = summary().querySelector('a');
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });

    link.dispatchEvent(event);

    expect(event.defaultPrevented).toBeTrue();
    expect(document.activeElement).toBe(fixture.nativeElement.querySelector('#reason-0'));
  }));
});
