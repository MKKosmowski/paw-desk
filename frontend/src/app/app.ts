import { CommonModule, NgFor } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';

interface Student {
  firstname: String;
  lastname: String;
  login: String;
  password: String;
}

interface LoginData {
  login: String;
  password: String;
}

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule],
  // templateUrl: './app.html',
  template: `
    <h1>System logowania</h1>
    <h2>Rejestracja</h2>
    <form #registration="ngForm" name="registrationForm" (submit)="register(registration)">
      <label>Imię: <input type="text" name="firstname" ngModel /></label>
      <label>Nazwisko: <input type="text" name="lastname" ngModel /></label>
      <label>Login: <input type="text" name="login" ngModel /></label>
      <label>Hasło: <input type="password" name="password" ngModel /></label>

      <button type="submit" name="zarejestruj">Zarejestruj</button>
    </form>

    <p>{{ message() }}</p>

    <h2>Logownie</h2>
    <form #signinForm="ngForm" name="loginForm" (submit)="signIn(signinForm)">
      <label>Login: <input type="text" name="login" ngModel /></label>
      <label>Hasło: <input type="password" name="password" ngModel /></label>

      <button type="submit" name="zarejestruj">Zarejestruj</button>
    </form>

    <p>{{ loginMessage() }}</p>
  `,
  styleUrl: './app.css',
})
export class App {
  message = signal<string>('');
  loginMessage = signal<string>('');

  constructor(private http: HttpClient) {}

  register(form: NgForm) {
    const values = form.value as Student;

    this.http.post<any>('http://localhost:3000/api/registration', values).subscribe({
      next: (res) => {
        this.message.set(res.message);
      },
      error: (res) => {
        this.message.set('Błąd rejestracji: ' + res.error.message);
      },
    });
  }

  signIn(form: NgForm) {
    const values = form.value as LoginData;

    this.http.post<any>('http://localhost:3000/api/login', values).subscribe({
      next: (res) => {
        this.loginMessage.set('Logowanie poprawne');
      },
      error: (res) => {
        this.loginMessage.set(`Błąd logowania ${res.error.message}`);
      },
    });
  }
}
