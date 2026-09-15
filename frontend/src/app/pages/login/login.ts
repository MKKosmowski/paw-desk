import { HttpClient } from '@angular/common/http';
import { Component, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  loginMessage = signal<string>('');

  constructor(private http: HttpClient) {}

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
