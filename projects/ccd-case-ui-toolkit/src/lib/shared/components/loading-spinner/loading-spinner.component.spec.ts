import { ComponentFixture, fakeAsync, TestBed, tick, waitForAsync } from '@angular/core/testing';
import { MockRpxTranslatePipe } from '../../test/mock-rpx-translate.pipe';
import { LoadingSpinnerComponent } from './loading-spinner.component';

describe('LoadingSpinnerComponent', () => {
  let component: LoadingSpinnerComponent;
  let fixture: ComponentFixture<LoadingSpinnerComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [LoadingSpinnerComponent, MockRpxTranslatePipe]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(LoadingSpinnerComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display immediately and politely announce the text if the spinner is still present', fakeAsync(() => {
    fixture.detectChanges();
    const status = fixture.nativeElement.querySelector('[role="status"]');
    expect(fixture.nativeElement.querySelector('p').textContent).toBe('Loading');
    expect(status.textContent).toBe('');

    tick(100);
    fixture.detectChanges();

    expect(status.textContent).toBe('Loading');
  }));

  it('should display and announce custom loading text', fakeAsync(() => {
    fixture.componentRef.setInput('loadingText', 'Loading instead of Searching');
    fixture.detectChanges();
    tick(100);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('p').textContent).toBe('Loading instead of Searching');
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toBe('Loading instead of Searching');
  }));

  it('should cancel the pending announcement if the spinner is destroyed', fakeAsync(() => {
    fixture.detectChanges();
    tick(50);

    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toBe('');
    fixture.destroy();
  }, { flush: false }));
});
