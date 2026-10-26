import { Component, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';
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

  constructor(private userService: User) {}

  register(form: NgForm) {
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
      },
      (message) => {
        this.messageType.set('error');
        this.message.set(`Błąd rejestracji: ${message}`);
      },
    );
  }
}
