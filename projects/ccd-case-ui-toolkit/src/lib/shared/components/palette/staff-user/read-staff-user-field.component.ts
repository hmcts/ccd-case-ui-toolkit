import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { Subscription, of, timer } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { CaseworkerService } from '../../case-editor/services/case-worker.service';
import { JurisdictionService } from '../../../services';
import { AbstractFieldReadComponent } from '../base-field/abstract-field-read.component';

@Component({
  selector: 'ccd-read-staff-user-field',
  templateUrl: './read-staff-user-field.component.html',
  standalone: false
})
export class ReadStaffUserFieldComponent extends AbstractFieldReadComponent implements OnInit, OnDestroy {

  public displayName: string;
  public isLoading = false;
  protected readonly showLoadingStatus = signal(false);
  private sub: Subscription;

  constructor(private readonly caseworkerService: CaseworkerService,
              private readonly jurisdictionService: JurisdictionService) {
    super();
  }

  public ngOnInit(): void {
    const idamId = this.caseField?.value?.idamId;
    if (idamId) {
      this.isLoading = true;
      this.sub = this.caseworkerService.getUserByIdamId(idamId).pipe(
        catchError(() => of(null)),
        switchMap(caseworker => {
          if (caseworker) {
            return of(`${caseworker.firstName} ${caseworker.lastName}`.trim());
          }
          return this.jurisdictionService.getJudicialUserByIdamId(idamId).pipe(
            map(judicialUser => judicialUser ? (judicialUser.fullName || judicialUser.knownAs || '') : '')
          );
        })
      ).subscribe(
        (displayName: string) => {
          this.displayName = displayName;
          this.isLoading = false;
        },
        () => this.isLoading = false
      );
      if (this.isLoading) {
        this.sub.add(timer(100).subscribe(() => this.showLoadingStatus.set(true)));
      }
    }
  }

  public ngOnDestroy(): void {
    if (this.sub) {
      this.sub.unsubscribe();
    }
  }
}
