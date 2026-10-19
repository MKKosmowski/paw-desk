import { HttpClient } from '@angular/common/http';
import {Component, inject, OnInit, output, signal} from '@angular/core';
import { Router } from '@angular/router';
import {User} from '../../services/user';

@Component({
  selector: 'app-dashboard',
  imports: [],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  info = signal<string>('');
  router = inject(Router);
  userService = inject(User)

  constructor(private httpClient: HttpClient) {}

  ngOnInit() {
    this.info.set(`Witaj ${this.userService.firstName} ${this.userService.lastName}`)
  }

  logout() {
    this.httpClient
      .post('http://localhost:3000/api/logout', {}, { withCredentials: true })
      .subscribe({
        next: (value) => {
          this.userService.logout();
          this.router.navigate(['/']);
        },

        error: (err) => {
          this.info.set('Błąd wylogowania');
        },
      });
  }
}
