import { Component, ElementRef, EventEmitter, HostListener, Input, Output, ViewChild } from '@angular/core';
import { CaseFileViewOverlayMenuItem } from './case-file-view-overlay-menu-item.model';

@Component({
  selector: 'ccd-case-file-view-overlay-menu',
  templateUrl: './case-file-view-overlay-menu.component.html',
  styleUrls: ['./case-file-view-overlay-menu.component.scss'],
  standalone: false
})
export class CaseFileViewOverlayMenuComponent {
  @Input() public title: string = '';
  @Input() public menuItems: CaseFileViewOverlayMenuItem[];

  @Input() public isOpen = false;
  @Output() public isOpenChange = new EventEmitter<boolean>();

  @ViewChild('triggerButton') private readonly triggerButton: ElementRef<HTMLButtonElement> | undefined;
  @ViewChild('menu') private readonly menu: ElementRef<HTMLElement> | undefined;

  /**
   * The open menu sits above a full-page backdrop, so close it once focus moves anywhere outside it (WCAG 2.4.11):
   * otherwise keyboard users tab through page content hidden behind the backdrop.
   */
  @HostListener('document:focusin', ['$event'])
  public onDocumentFocusIn(event: FocusEvent): void {
    const target = event.target as Node | null;
    if (!this.isOpen || !target || this.menu?.nativeElement.contains(target) || this.triggerButton?.nativeElement.contains(target)) {
      return;
    }
    this.closeOverlay();
  }

  /** Escape and Tab close the menu and return focus to its button, as menu buttons do. */
  public onMenuKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      this.closeOverlay();
      this.triggerButton?.nativeElement.focus();
    }
  }

  public closeOverlay(): void {
    const isOpen = false;

    this.isOpen = isOpen;
    this.isOpenChange.emit(isOpen);
  }

  public setOpen() {
    this.isOpen = !this.isOpen;
    if(this.isOpen) {
      setTimeout(()=>{
        const el = document.querySelector('.overlay-menu__item:first-of-type');
        if(el) { (el as HTMLElement).focus(); }
      },0);
    }
  }
}
