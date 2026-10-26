import { HttpClient } from '@angular/common/http';
import {Component, inject, OnInit, output, signal} from '@angular/core';
import { Router } from '@angular/router';
import {User} from '../../services/user';
import {FormsModule} from '@angular/forms';
import {CommonModule} from '@angular/common';

@Component({
  selector: 'app-dashboard',
  imports: [FormsModule, CommonModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  info = signal<string>('');
  router = inject(Router);
  userService = inject(User);

  title: String = "";
  entryInfo = signal<string>('');
  entries = signal<Entry[]>([]);

  constructor(private httpClient: HttpClient) {}

  ngOnInit() {
    this.info.set(`Witaj ${this.userService.firstName} ${this.userService.lastName}`)
    this.fetchEntries()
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

  addEntry() {
    this.httpClient.post('http://localhost:3000/api/entry', {title: this.title}, { withCredentials: true }).subscribe({
      next: (res: any) => {
        this.entryInfo.set(res.message);
        this.fetchEntries()
      },
      error: (err) => {
        this.entryInfo.set("Błąd dodawania");
      }
    })
  }

  fetchEntries() {
    this.httpClient.get("http://localhost:3000/api/entries/").subscribe({
      next: (res: any) => {
        this.entries.set(res.entries);
      },
      error: (err) => {}
    })
  }
}
