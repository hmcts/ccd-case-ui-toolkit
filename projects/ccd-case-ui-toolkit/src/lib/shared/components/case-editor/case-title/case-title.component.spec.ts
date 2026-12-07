import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick, waitForAsync } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { RpxTranslatePipe, RpxTranslationService } from 'rpx-xui-translation';
import { BehaviorSubject } from 'rxjs';
import { LabelSubstitutorModule } from '../../../directives/substitutor';
import { CaseField } from '../../../domain/definition';
import { CaseTitleComponent } from './case-title.component';

@Component({ selector: 'ccd-markdown', template: '{{ content }}', standalone: false })
class MarkdownStubComponent {
  @Input() public content: string;
}

@Component({
  template: `<ccd-case-title [template]="title" [caseFields]="fields" [formGroup]="form"
                              [demoteHeading]="demote"></ccd-case-title>`,
  standalone: false
})
class HostComponent {
  public title = '# Case for ${personName}';
  public demote = false;
  public form: FormGroup = new FormGroup({ personName: new FormControl('FORM_PRIVATE_NAME') });
  public fields = [Object.assign(new CaseField(), {
    id: 'personName', field_type: { id: 'Text', type: 'Text' }, value: 'SAVED_PRIVATE_NAME'
  })];
}

describe('CaseTitleComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let language$: BehaviorSubject<string>;
  let results: Map<string, BehaviorSubject<string>>;
  let service: { language: string; language$: any; getTranslation$: jasmine.Spy };

  const english = '# Case for ${personName}';
  const welsh = '# Achos ar gyfer ${personName}';
  const result = (phrase = english): BehaviorSubject<string> => {
    if (!results.has(phrase)) {
      results.set(phrase, new BehaviorSubject(phrase));
    }
    return results.get(phrase);
  };
  const content = (): string => fixture.debugElement.query(By.directive(MarkdownStubComponent))?.componentInstance.content;
  const component = (): CaseTitleComponent => fixture.debugElement.query(By.directive(CaseTitleComponent)).componentInstance;
  const setLanguage = (language: string): void => {
    service.language = language;
    language$.next(language);
  };
  const expectTemplateOnlyRequests = (): void => {
    expect(service.getTranslation$.calls.allArgs().every(args => !args[0].includes('PRIVATE'))).toBe(true);
  };

  beforeEach(waitForAsync(() => {
    language$ = new BehaviorSubject('en');
    results = new Map();
    service = {
      language: 'en', language$: language$.asObservable(),
      getTranslation$: jasmine.createSpy('getTranslation$').and.callFake(phrase => result(phrase).asObservable())
    };
    TestBed.configureTestingModule({
      imports: [CommonModule, LabelSubstitutorModule],
      declarations: [HostComponent, CaseTitleComponent, MarkdownStubComponent, RpxTranslatePipe],
      providers: [{ provide: RpxTranslationService, useValue: service }]
    }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
  }));

  it('should interpolate English using the current form rather than stored case values', () => {
    fixture.detectChanges();

    expect(content()).toBe('# Case for FORM_PRIVATE_NAME');
    expect(component().titleFields[0].translationHandledLocally).toBe(true);
    expect(service.getTranslation$).not.toHaveBeenCalled();
    expect(host.title).toBe(english);
    expect(host.fields[0].value).toBe('SAVED_PRIVATE_NAME');
  });

  it('should keep English while waiting and apply a delayed Welsh template without translating resolved text', () => {
    fixture.detectChanges();
    setLanguage('cy');
    fixture.detectChanges();

    expect(content()).toBe('# Case for FORM_PRIVATE_NAME');
    expect(component().titleFields[0].translationHandledLocally).toBe(true);
    expect(service.getTranslation$).toHaveBeenCalledOnceWith(english);
    result().next(english + ' [Translation in progress]');
    fixture.detectChanges();
    expect(content()).toBe('# Case for FORM_PRIVATE_NAME');

    result().next(welsh);
    fixture.detectChanges();

    expect(content()).toBe('# Achos ar gyfer FORM_PRIVATE_NAME');
    expect(component().titleFields[0].isTranslated).toBe(true);
    expect(service.getTranslation$).toHaveBeenCalledOnceWith(english);
    expectTemplateOnlyRequests();
  });

  it('should use a cached Welsh template on first render', () => {
    setLanguage('cy');
    result().next(welsh);
    fixture.detectChanges();

    expect(content()).toBe('# Achos ar gyfer FORM_PRIVATE_NAME');
    expectTemplateOnlyRequests();
  });

  it('should preserve the locally interpolated English fallback on empty and English emissions', () => {
    setLanguage('cy');
    fixture.detectChanges();
    result().next('');
    result().next(english);
    fixture.detectChanges();

    expect(content()).toBe('# Case for FORM_PRIVATE_NAME');
    expect(component().titleFields[0].isTranslated).toBe(false);
    expect(component().titleFields[0].translationHandledLocally).toBe(true);
    expectTemplateOnlyRequests();
  });

  it('should continue translating titles that contain no placeholders', () => {
    host.title = 'Make a payment';
    fixture.detectChanges();
    expect(content()).toBe('Make a payment');

    setLanguage('cy');
    result(host.title).next('Gwneud taliad');
    fixture.detectChanges();

    expect(content()).toBe('Gwneud taliad');
    expect(service.getTranslation$).toHaveBeenCalledWith('Make a payment');
  });

  it('should use readonly context values when the placeholder is absent from the form', () => {
    host.form = new FormGroup({});
    fixture.detectChanges();

    expect(content()).toBe('# Case for SAVED_PRIVATE_NAME');
    expect(service.getTranslation$).not.toHaveBeenCalled();
  });

  it('should include disabled form controls', () => {
    host.form.controls.personName.disable();
    fixture.detectChanges();

    expect(content()).toBe('# Case for FORM_PRIVATE_NAME');
  });

  it('should rebuild from the original template when a form value changes', fakeAsync(() => {
    setLanguage('cy');
    result().next(welsh);
    fixture.detectChanges();
    const previousField = component().titleFields[0];

    host.form.controls.personName.setValue('NEW_PRIVATE_NAME');
    tick();
    fixture.detectChanges();

    expect(content()).toBe('# Achos ar gyfer NEW_PRIVATE_NAME');
    expect(component().titleFields[0]).not.toBe(previousField);
    expect(component().titleFields[0].originalLabel).toBe(english);
    expect(result().observers.length).toBe(1);
    expectTemplateOnlyRequests();
  }));

  it('should use the latest form value when Welsh arrives before the scheduled refresh', fakeAsync(() => {
    setLanguage('cy');
    fixture.detectChanges();
    host.form.controls.personName.setValue('LATEST_PRIVATE_NAME');
    result().next(welsh);
    fixture.detectChanges();
    expect(content()).toBe('# Achos ar gyfer LATEST_PRIVATE_NAME');

    tick();
    fixture.detectChanges();
    expect(content()).toBe('# Achos ar gyfer LATEST_PRIVATE_NAME');
    expectTemplateOnlyRequests();
  }));

  it('should detach from a replaced form', fakeAsync(() => {
    fixture.detectChanges();
    const oldForm = host.form;
    host.form = new FormGroup({ personName: new FormControl('REPLACEMENT_PRIVATE_NAME') });
    fixture.detectChanges();
    const currentField = component().titleFields[0];

    oldForm.controls.personName.setValue('OLD_PRIVATE_NAME');
    tick();
    fixture.detectChanges();

    expect(content()).toBe('# Case for REPLACEMENT_PRIVATE_NAME');
    expect(component().titleFields[0]).toBe(currentField);
  }));

  it('should discard an old translation when the source title changes', () => {
    setLanguage('cy');
    fixture.detectChanges();
    const oldResult = result();
    host.title = 'Payment for ${personName}';
    fixture.detectChanges();
    oldResult.next(welsh);
    fixture.detectChanges();

    expect(oldResult.observers.length).toBe(0);
    expect(content()).toBe('Payment for FORM_PRIVATE_NAME');
    result(host.title).next('Taliad ar gyfer ${personName}');
    fixture.detectChanges();
    expect(content()).toBe('Taliad ar gyfer FORM_PRIVATE_NAME');
    expectTemplateOnlyRequests();
  });

  it('should not apply late Welsh emissions after returning to English', () => {
    fixture.detectChanges();
    setLanguage('cy');
    setLanguage('en');
    result().next(welsh);
    fixture.detectChanges();

    expect(content()).toBe('# Case for FORM_PRIVATE_NAME');
    expect(result().observers.length).toBe(0);
    expect(component().titleFields[0].translationHandledLocally).toBe(true);
  });

  it('should release subscriptions after repeated language switches and destruction', () => {
    fixture.detectChanges();
    setLanguage('cy');
    setLanguage('en');
    setLanguage('cy');
    fixture.detectChanges();
    expect(result().observers.length).toBe(1);

    fixture.destroy();

    expect(result().observers.length).toBe(0);
    expect(language$.observers.length).toBe(0);
  });

  it('should cancel pending form refreshes on destruction', fakeAsync(() => {
    fixture.detectChanges();
    const titleComponent = component();
    const refresh = spyOn<any>(titleComponent, 'refreshTitle').and.callThrough();
    host.form.controls.personName.setValue('NEW_PRIVATE_NAME');
    fixture.destroy();
    tick();

    expect(refresh).not.toHaveBeenCalled();
  }));

  it('should demote only level-one headings when requested', () => {
    host.demote = true;
    fixture.detectChanges();
    expect(content()).toBe('## Case for FORM_PRIVATE_NAME');
    expect(component().formatTitle('## Existing heading')).toBe('## Existing heading');
    expect(component().formatTitle('Plain title')).toBe('Plain title');
  });

  it('should render no markdown for an empty title', () => {
    host.title = '';
    fixture.detectChanges();

    expect(content()).toBeUndefined();
    expect(component().formatTitle(null)).toBe('');
    expect(service.getTranslation$).not.toHaveBeenCalled();
  });
});
