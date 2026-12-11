import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Component, DestroyRef, Input, OnInit, ViewEncapsulation } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { distinctUntilChanged } from 'rxjs';
import { RpxTranslationService } from 'rpx-xui-translation';

@Component({
  selector: 'ccd-loading-spinner',
  templateUrl: './loading-spinner.component.html',
  styleUrls: ['./loading-spinner.component.scss'],
  encapsulation: ViewEncapsulation.None,
  standalone: false
})

export class LoadingSpinnerComponent implements OnInit {
  @Input() public loadingText = 'Loading';

  constructor(
    private readonly liveAnnouncer: LiveAnnouncer,
    private readonly translationService: RpxTranslationService,
    private readonly destroyRef: DestroyRef
  ) {}

  public ngOnInit(): void {
    this.translationService.getTranslation$(this.loadingText).pipe(
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(message => void this.liveAnnouncer.announce(message, 'polite'));
  }
}
