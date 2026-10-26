import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {User} from '../../services/user';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  loginMessage = signal<string>('');
  router = inject(Router);
  userService = inject(User)

  constructor(private http: HttpClient) {}

  signIn(form: NgForm) {
    const values = form.value as LoginData;
    const login = values['login'];
    const password = values['password'];

    this.http
      .post<any>('http://localhost:3000/api/login', values, { withCredentials: true })
      .subscribe({
        next: (res) => {
          this.userService.login(res.user.firstname, res.user.lastname);
          this.router.navigate(['/dashboard']);
        },
        error: (res) => {
          this.loginMessage.set(`Błąd logowania ${res.error.message}`);
        },
      });
  }
}
