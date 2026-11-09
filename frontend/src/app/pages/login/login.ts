import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LoginData } from '../../../models/user';
import { PasswordResetModalComponent } from '../../components/password-reset-modal/password-reset-modal';
import { User } from '../../services/user';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink, PasswordResetModalComponent],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  loginMessage = signal<string>('');
  loginMessageIsSuccess = signal<boolean>(false);
  isResetOpen = signal<boolean>(false);
  resetError = signal<string>('');
  router = inject(Router);
  userService = inject(User);

  openReset() {
    this.resetError.set('');
    this.isResetOpen.set(true);
  }

  closeReset() {
    this.isResetOpen.set(false);
  }

  sendResetRequest(data: LoginData) {
    const login = data.login.trim();
    if (!login) {
      this.resetError.set('Login musi być podany.');
      return;
    }
    if (data.password.length < 6) {
      this.resetError.set('Hasło musi mieć co najmniej 6 znaków.');
      return;
    }
    if (data.password.length > 100) {
      this.resetError.set('Hasło może mieć maksymalnie 100 znaków.');
      return;
    }

    this.userService.requestPasswordReset(
      { login, password: data.password },
      (message) => {
        this.closeReset();
        this.loginMessageIsSuccess.set(true);
        this.loginMessage.set(message);
      },
      (message) => this.resetError.set(message || 'Nie udało się wysłać prośby.'),
    );
  }

  signIn(form: NgForm) {
    this.loginMessageIsSuccess.set(false);
    if (!form.valid) {
      this.loginMessage.set('Uzupełnij wymagane pola.');
      return;
    }

    const values: LoginData = {
      login: form.value.login ?? '',
      password: form.value.password ?? '',
    };

    this.userService.login(
      values,
      () => this.router.navigate(['/dashboard']),
      (message) => this.loginMessage.set(`Błąd logowania ${message}`),
    );
  }
}
