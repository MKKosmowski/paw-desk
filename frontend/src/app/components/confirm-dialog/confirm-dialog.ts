import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  templateUrl: './confirm-dialog.html',
})
export class ConfirmDialogComponent {
  kicker = input('');
  title = input('');
  message = input('');
  confirmText = input('Potwierdź');
  confirm = output<void>();
  cancel = output<void>();
}
