import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { EntriesResponse, Entry } from '../../../models/entry';
import { User } from '../../services/user';
import { MessageResponse } from '../../../models/user';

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

  title = '';
  entryInfo = signal<string>('');
  entries = signal<Entry[]>([]);

  constructor(private httpClient: HttpClient) {}

  ngOnInit() {
    const currentUser = this.userService.currentUser();
    this.info.set(currentUser ? `Witaj ${currentUser.firstname} ${currentUser.lastname}` : '');
    this.fetchEntries();
  }

  logout() {
    this.userService.logout(
      () => this.router.navigate(['/']),
      () => this.info.set('Błąd wylogowania'),
    );
  }

  addEntry() {
    this.httpClient.post<MessageResponse>(
      'http://localhost:3000/api/entry',
      { title: this.title },
      { withCredentials: true },
    ).subscribe({
      next: (res) => {
        this.entryInfo.set(res.message);
        this.fetchEntries();
      },
      error: () => this.entryInfo.set('Błąd dodawania'),
    });
  }

  fetchEntries() {
    this.httpClient.get<EntriesResponse>('http://localhost:3000/api/entries/').subscribe({
      next: (res) => {
        this.entries.set(res.entries);
      },
      error: () => this.entryInfo.set('Błąd pobierania'),
    });
  }
}
