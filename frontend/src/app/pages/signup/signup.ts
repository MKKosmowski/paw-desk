import { Component, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { RegistrationData } from '../../../models/user';
import { User } from '../../services/user';

@Component({
  selector: 'app-signup',
  imports: [FormsModule, RouterLink],
  templateUrl: './signup.html',
  styleUrl: './signup.css',
})
export class Signup {
  message = signal<string>('');
  messageType = signal<'success' | 'error'>('success');

  constructor(
    private userService: User,
    private router: Router,
  ) {}

  register(form: NgForm) {
    const password: string = form.value.password ?? '';
    if (password && password.length < 6) {
      this.messageType.set('error');
      this.message.set('Hasło musi mieć co najmniej 6 znaków.');
      return;
    }

    if (!form.valid) {
      this.messageType.set('error');
      this.message.set('Uzupełnij wymagane pola.');
      return;
    }

    const values: RegistrationData = {
      firstname: form.value.firstname ?? '',
      lastname: form.value.lastname ?? '',
      login: form.value.login ?? '',
      password: form.value.password ?? '',
    };

    this.userService.register(
      values,
      (message) => {
        this.messageType.set('success');
        this.message.set(message);
        this.router.navigate(['/login']);
      },
      (message) => {
        this.messageType.set('error');
        this.message.set(`Błąd rejestracji: ${message}`);
      },
    );
  }
}
