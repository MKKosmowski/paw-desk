import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { RegistrationData } from '../../../models/user';
import { ToastService } from '../../services/toast';
import { User } from '../../services/user';

@Component({
  selector: 'app-signup',
  imports: [FormsModule, RouterLink],
  templateUrl: './signup.html',
  styleUrl: './signup.css',
})
export class Signup {
  constructor(
    private userService: User,
    private router: Router,
    private toastService: ToastService,
  ) {}

  register(form: NgForm) {
    const password: string = form.value.password ?? '';
    if (password && password.length < 6) {
      this.toastService.error('Hasło musi mieć co najmniej 6 znaków.');
      return;
    }

    if (!form.valid) {
      this.toastService.error('Uzupełnij wymagane pola.');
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
        this.toastService.success(message);
        this.router.navigate(['/login']);
      },
      (message) => {
        this.toastService.error(`Błąd rejestracji: ${message}`);
      },
    );
  }
}
