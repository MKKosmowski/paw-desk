import { HttpClient } from '@angular/common/http';
import { Component, inject, output, signal } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-dashboard',
  imports: [],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  info = signal<string>('');
  router = inject(Router);

  constructor(private httpClient: HttpClient) {}

  logout() {
    this.httpClient
      .post('http://localhost:3000/api/logout', {}, { withCredentials: true })
      .subscribe({
        next: (value) => {
          this.router.navigate(['/']);
        },

        error: (err) => {
          this.info.set('Błąd wylogowania');
        },
      });
  }
}
