import { ComponentFixture, fakeAsync, TestBed, tick, waitForAsync } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';

import { ReadStaffUserFieldComponent } from './read-staff-user-field.component';
import { CaseworkerService } from '../../case-editor/services/case-worker.service';
import { Caseworker } from '../../../domain/work-allocation/case-worker.model';
import { JurisdictionService } from '../../../services';
import { MockRpxTranslatePipe } from '../../../test/mock-rpx-translate.pipe';

describe('ReadStaffUserFieldComponent', () => {
  let fixture: ComponentFixture<ReadStaffUserFieldComponent>;
  let component: ReadStaffUserFieldComponent;
  let caseworkerService: jasmine.SpyObj<CaseworkerService>;
  let jurisdictionService: jasmine.SpyObj<JurisdictionService>;

  beforeEach(waitForAsync(() => {
    caseworkerService = jasmine.createSpyObj<CaseworkerService>(
      'CaseworkerService',
      ['getUserByIdamId']
    );

    jurisdictionService = jasmine.createSpyObj<JurisdictionService>(
      'JurisdictionService',
      ['getJudicialUserByIdamId']
    );

    TestBed.configureTestingModule({
      declarations: [ReadStaffUserFieldComponent, MockRpxTranslatePipe],
      providers: [
        {
          provide: CaseworkerService,
          useValue: caseworkerService
        },
        {
          provide: JurisdictionService,
          useValue: jurisdictionService
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ReadStaffUserFieldComponent);
    component = fixture.componentInstance;
  }));

  it('should create', () => {
    component.caseField = { metadata: true } as any;

    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  it('should render the caseworker display name', () => {
    caseworkerService.getUserByIdamId.and.returnValue(
      of({
        firstName: 'Alex',
        lastName: 'Staff'
      } as any)
    );

    component.caseField = {
      value: {
        idamId: '123'
      }
    } as any;

    fixture.detectChanges();

    expect(caseworkerService.getUserByIdamId).toHaveBeenCalledWith('123');
    expect(component.displayName).toBe('Alex Staff');
    expect(fixture.nativeElement.textContent).toContain('Alex Staff');
  });

  it('publishes a delayed loading message and the display name in the same status region', fakeAsync(() => {
    const lookup = new Subject<Caseworker>();
    caseworkerService.getUserByIdamId.and.returnValue(lookup.asObservable());
    component.caseField = { value: { idamId: '123' } } as any;

    fixture.detectChanges();

    const status = fixture.nativeElement.querySelector('output');
    expect(status.textContent).toBe('');
    expect(fixture.nativeElement.querySelector('ccd-loading-spinner')).toBeNull();

    tick(99);
    fixture.detectChanges();
    expect(status.textContent).toBe('');

    tick(1);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('output')).toBe(status);
    expect(status.textContent).toBe(' Loading');

    lookup.next({
      firstName: 'Alex',
      lastName: 'Staff',
      idamId: '123',
      email: 'alex.staff@example.com',
      location: null,
      roleCategories: []
    });
    lookup.complete();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('output')).toBe(status);
    expect(status.textContent).toBe('Alex Staff');
  }));

  it('should render the judicial user display name when caseworker is not found', () => {
    caseworkerService.getUserByIdamId.and.returnValue(of(null));

    jurisdictionService.getJudicialUserByIdamId.and.returnValue(
      of({
        fullName: 'Alex Judge'
      } as any)
    );

    component.caseField = {
      value: {
        idamId: '123'
      }
    } as any;

    fixture.detectChanges();

    expect(caseworkerService.getUserByIdamId).toHaveBeenCalledWith('123');
    expect(jurisdictionService.getJudicialUserByIdamId)
      .toHaveBeenCalledWith('123');
    expect(component.displayName).toBe('Alex Judge');
    expect(fixture.nativeElement.textContent).toContain('Alex Judge');
  });

  it('should fall back to the judicial user when the caseworker request fails', () => {
    caseworkerService.getUserByIdamId.and.returnValue(
      throwError(() => new Error('Caseworker not found'))
    );

    jurisdictionService.getJudicialUserByIdamId.and.returnValue(
      of({
        fullName: 'Alex Judge'
      } as any)
    );

    component.caseField = {
      value: {
        idamId: '123'
      }
    } as any;

    fixture.detectChanges();

    expect(jurisdictionService.getJudicialUserByIdamId)
      .toHaveBeenCalledWith('123');
    expect(component.displayName).toBe('Alex Judge');
  });

  it('should use knownAs when judicial user fullName is not available', () => {
    caseworkerService.getUserByIdamId.and.returnValue(of(null));

    jurisdictionService.getJudicialUserByIdamId.and.returnValue(
      of({
        fullName: null,
        knownAs: 'Judge Alex'
      } as any)
    );

    component.caseField = {
      value: {
        idamId: '123'
      }
    } as any;

    fixture.detectChanges();

    expect(component.displayName).toBe('Judge Alex');
    expect(fixture.nativeElement.textContent).toContain('Judge Alex');
  });

  it('should render nothing when there is no persisted value', () => {
    component.caseField = {
      value: null
    } as any;

    fixture.detectChanges();

    expect(caseworkerService.getUserByIdamId).not.toHaveBeenCalled();
    expect(jurisdictionService.getJudicialUserByIdamId).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent.trim()).toBe('');
  });

  it('should not call the services when idamId is not present', () => {
    component.caseField = {
      value: {}
    } as any;

    fixture.detectChanges();

    expect(caseworkerService.getUserByIdamId).not.toHaveBeenCalled();
    expect(jurisdictionService.getJudicialUserByIdamId).not.toHaveBeenCalled();
  });
});
