import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LoginData } from '../../../models/user';
import { User } from '../../services/user';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  loginMessage = signal<string>('');
  router = inject(Router);
  userService = inject(User);

  signIn(form: NgForm) {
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
