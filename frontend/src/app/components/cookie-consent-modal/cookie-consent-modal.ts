import { AfterViewInit, Component, ElementRef, output, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-cookie-consent-modal',
  imports: [RouterLink],
  templateUrl: './cookie-consent-modal.html',
  styleUrl: './cookie-consent-modal.css',
})
export class CookieConsentModalComponent implements AfterViewInit {
  accept = output<void>();

  private readonly acceptButton = viewChild<ElementRef<HTMLButtonElement>>('acceptButton');

  ngAfterViewInit(): void {
    this.acceptButton()?.nativeElement.focus();
  }
}
