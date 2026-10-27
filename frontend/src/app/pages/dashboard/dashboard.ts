import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import {
  Entry as EntryData,
  EntryCategory,
  EntryMessage,
  EntryStatus,
} from '../../../models/entry';
import { Entry } from '../../services/entry';
import { User } from '../../services/user';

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
  entryService = inject(Entry);

  title = '';
  description = '';
  category: EntryCategory = 'other';
  status: EntryStatus = 'in_progress';
  entryInfo = signal<string>('');
  entries = signal<EntryData[]>([]);
  editingEntryId = signal<string | null>(null);
  editTitle = '';
  editDescription = '';
  editCategory: EntryCategory = 'other';
  editStatus: EntryStatus = 'in_progress';
  selectedEntryId = signal<string | null>(null);
  selectedEntry = computed(() =>
    this.entries().find((entry) => entry._id === this.selectedEntryId()) ?? null,
  );
  messages = signal<EntryMessage[]>([]);
  messageContent = '';
  closeMessage = false;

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
    this.entryService.addEntry(
      this.title,
      this.description,
      this.category,
      this.status,
      (message) => {
        this.entryInfo.set(message);
        this.fetchEntries();
      },
      () => this.entryInfo.set('Błąd dodawania'),
    );
  }

  fetchEntries() {
    this.entryService.getEntries(
      (entries) => this.entries.set(entries),
      () => this.entryInfo.set('Błąd pobierania'),
    );
  }

  editEntry(entry: EntryData) {
    this.editingEntryId.set(entry._id);
    this.editTitle = entry.title;
    this.editDescription = entry.description;
    this.editCategory = entry.category;
    this.editStatus = entry.status;
  }

  cancelEdit() {
    this.editingEntryId.set(null);
  }

  updateEntry() {
    const entryId = this.editingEntryId();
    if (!entryId) {
      return;
    }

    this.entryService.updateEntry(
      entryId,
      this.editTitle,
      this.editDescription,
      this.editCategory,
      this.editStatus,
      (message) => {
        this.entryInfo.set(message);
        this.cancelEdit();
        this.fetchEntries();
      },
      () => this.entryInfo.set('Błąd aktualizacji'),
    );
  }

  deleteEntry(id: string) {
    if (!window.confirm('Czy na pewno chcesz usunąć ten wpis?')) {
      return;
    }

    this.entryService.deleteEntry(
      id,
      (message) => {
        this.entryInfo.set(message);
        this.fetchEntries();
      },
      () => this.entryInfo.set('Błąd usuwania'),
    );
  }

  toggleMessages(id: string) {
    if (this.selectedEntryId() === id) {
      this.selectedEntryId.set(null);
      this.messages.set([]);
      return;
    }

    this.selectedEntryId.set(id);
    this.fetchMessages(id);
  }

  fetchMessages(entryId: string) {
    this.entryService.getMessages(
      entryId,
      (messages) => this.messages.set(messages),
      () => this.entryInfo.set('Błąd pobierania wiadomości'),
    );
  }

  addMessage() {
    const entryId = this.selectedEntryId();
    if (!entryId) {
      return;
    }

    this.entryService.addMessage(
      entryId,
      this.messageContent,
      this.closeMessage,
      (message) => {
        this.entryInfo.set(message);
        this.messageContent = '';
        this.closeMessage = false;
        this.fetchEntries();
        this.fetchMessages(entryId);
      },
      () => this.entryInfo.set('Błąd dodawania wiadomości'),
    );
  }
}
