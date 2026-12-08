import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CaseField } from '../../domain/definition/case-field.model';
import { MockRpxTranslatePipe } from '../../test/mock-rpx-translate.pipe';
import { CcdSkipRpxTranslatePipe } from './ccd-skip-rpx-translate.pipe';

@Component({
  template: '{{ (field | ccdSkipRpxTranslate) ? field.label : (field.label | rpxTranslate) }}',
  standalone: false
})
class TestHostComponent {
  field = { label: 'Ordinary label', isTranslated: false, labelRequiresInterpolation: false };
}

describe('CcdSkipRpxTranslatePipe', () => {
  const pipe = new CcdSkipRpxTranslatePipe();

  [false, true].forEach(isTranslated => {
    [false, true].forEach(labelRequiresInterpolation => {
      const expected = isTranslated || labelRequiresInterpolation;

      it(`should return ${expected} for a plain object with flags ${isTranslated}, ${labelRequiresInterpolation}`, () => {
        expect(pipe.transform({ isTranslated, labelRequiresInterpolation })).toBe(expected);
      });

      it(`should return ${expected} for a CaseField with flags ${isTranslated}, ${labelRequiresInterpolation}`, () => {
        const field = new CaseField();
        field.isTranslated = isTranslated;
        field.labelRequiresInterpolation = labelRequiresInterpolation;

        expect(pipe.transform(field)).toBe(expected);
      });
    });
  });

  it('should allow translation when the field or its flags are absent', () => {
    expect(pipe.transform(null)).toBe(false);
    expect(pipe.transform(undefined)).toBe(false);
    expect(pipe.transform({})).toBe(false);
  });

  describe('template change detection', () => {
    beforeEach(() => {
      TestBed.configureTestingModule({
        imports: [CcdSkipRpxTranslatePipe],
        declarations: [TestHostComponent, MockRpxTranslatePipe]
      });
    });

    it('should react to flag changes on the same object without passing resolved labels to rpxTranslate', () => {
      const translateSpy = spyOn(MockRpxTranslatePipe.prototype, 'transform')
        .and.callFake((label: string) => `Translated: ${label}`);
      const fixture = TestBed.createComponent(TestHostComponent);
      const field = fixture.componentInstance.field;
      const displayed = () => fixture.nativeElement.textContent.trim();

      fixture.detectChanges();
      expect(displayed()).toBe('Translated: Ordinary label');
      expect(translateSpy).toHaveBeenCalledWith('Ordinary label');
      translateSpy.calls.reset();

      field.labelRequiresInterpolation = true;
      field.label = 'Resolved English with private value';
      fixture.detectChanges();
      expect(displayed()).toBe(field.label);
      expect(translateSpy).not.toHaveBeenCalled();

      // Simulate completion of the asynchronous Welsh template translation.
      field.isTranslated = true;
      field.label = 'Resolved Welsh with private value';
      fixture.detectChanges();
      expect(displayed()).toBe(field.label);
      expect(translateSpy).not.toHaveBeenCalled();

      field.labelRequiresInterpolation = false;
      fixture.detectChanges();
      expect(displayed()).toBe(field.label);
      expect(translateSpy).not.toHaveBeenCalled();

      field.isTranslated = false;
      field.label = 'Another ordinary label';
      fixture.detectChanges();
      expect(displayed()).toBe('Translated: Another ordinary label');
      expect(translateSpy).toHaveBeenCalledWith(field.label);
      expect(fixture.componentInstance.field).toBe(field);
    });
  });
});
