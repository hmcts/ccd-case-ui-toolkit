import { Component, DestroyRef, Input, OnInit, ViewEncapsulation, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { timer } from 'rxjs';

@Component({
  selector: 'ccd-loading-spinner',
  templateUrl: './loading-spinner.component.html',
  styleUrls: ['./loading-spinner.component.scss'],
  encapsulation: ViewEncapsulation.None,
  standalone: false
})

export class LoadingSpinnerComponent implements OnInit {
  @Input() public loadingText = 'Loading';
  protected readonly showLoadingStatus = signal(false);

  constructor(private readonly destroyRef: DestroyRef) {}

  public ngOnInit(): void {
    // Let assistive technology register the empty live region before adding its text.
    timer(100).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(() => this.showLoadingStatus.set(true));
  }
}
