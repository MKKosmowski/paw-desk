import { Component, inject } from '@angular/core';

import { ToastService } from '../../services/toast';

/** Wyświetla toasty Bootstrapa w prawym górnym rogu ekranu. Wygląd zmieniasz w toast-container.html. */
@Component({
  selector: 'app-toast-container',
  templateUrl: './toast-container.html',
})
export class ToastContainerComponent {
  toastService = inject(ToastService);
}
