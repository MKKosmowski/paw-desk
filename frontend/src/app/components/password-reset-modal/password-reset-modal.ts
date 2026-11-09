import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LoginData } from '../../../models/user';

@Component({
  selector: 'app-password-reset-modal',
  imports: [FormsModule],
  templateUrl: './password-reset-modal.html',
  styleUrl: './password-reset-modal.css',
})
export class PasswordResetModalComponent {
  error = input<string>('');
  save = output<LoginData>();
  cancel = output<void>();
  clearError = output<void>();

  login = '';
  password = '';
}
