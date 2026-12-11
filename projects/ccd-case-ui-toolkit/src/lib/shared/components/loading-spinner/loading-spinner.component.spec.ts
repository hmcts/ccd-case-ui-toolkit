import { LiveAnnouncer } from '@angular/cdk/a11y';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { of } from 'rxjs';
import { RpxTranslationService } from 'rpx-xui-translation';
import { MockRpxTranslatePipe } from '../../test/mock-rpx-translate.pipe';
import { LoadingSpinnerComponent } from './loading-spinner.component';

describe('LoadingSpinnerComponent', () => {
  let component: LoadingSpinnerComponent;
  let fixture: ComponentFixture<LoadingSpinnerComponent>;
  let liveAnnouncer: jasmine.SpyObj<LiveAnnouncer>;

  beforeEach(waitForAsync(() => {
    liveAnnouncer = jasmine.createSpyObj<LiveAnnouncer>('LiveAnnouncer', ['announce']);
    liveAnnouncer.announce.and.resolveTo();

    TestBed.configureTestingModule({
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      declarations: [ LoadingSpinnerComponent, MockRpxTranslatePipe ],
      providers: [
        { provide: RpxTranslationService, useValue: { getTranslation$: (text: string) => of(text) } },
        { provide: LiveAnnouncer, useValue: liveAnnouncer }
      ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(LoadingSpinnerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display and politely announce the loading text', () => {
    expect(fixture.debugElement.nativeElement.querySelector('div.spinner-inner-container p').textContent).toContain('Loading');
    expect(liveAnnouncer.announce).toHaveBeenCalledOnceWith('Loading', 'polite');
  });

  it('should display overriden loading text', () => {
    component.loadingText = 'Loading instead of Searching';
    fixture.detectChanges();
    expect(fixture.debugElement.nativeElement.querySelector('div.spinner-inner-container p').textContent).toContain('Loading instead of Searching');
  });
});
