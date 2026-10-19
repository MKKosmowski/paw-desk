import { HttpClient } from '@angular/common/http';
import { Component, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-signup',
  imports: [FormsModule, RouterLink],
  templateUrl: './signup.html',
  styleUrl: './signup.css',
})
export class Signup {
  message = signal<string>('');
  messageType = signal<'success' | 'error'>('success');

  constructor(private http: HttpClient) {}

  register(form: NgForm) {
    const values = form.value as Student;

    this.http.post<any>('http://localhost:3000/api/registration', values).subscribe({
      next: (res) => {
        this.messageType.set('success');
        this.message.set(res.message);
      },
      error: (res) => {
        this.messageType.set('error');
        this.message.set('Błąd rejestracji: ' + res.error.message);
      },
    });
  }
}
