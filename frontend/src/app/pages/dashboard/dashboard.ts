import { Component, computed, HostListener, inject, OnInit, signal } from '@angular/core';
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

type ModalType = 'add-entry' | 'edit-entry' | 'add-message' | 'delete-entry' | null;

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
  activeModal = signal<ModalType>(null);
  pendingDeleteEntry = signal<EntryData | null>(null);
  entryInfoIsError = computed(() => this.entryInfo().startsWith('Błąd'));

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
        this.closeModal();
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
    this.activeModal.set('edit-entry');
  }

  cancelEdit() {
    this.editingEntryId.set(null);
    this.closeModal();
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

  requestDeleteEntry(entry: EntryData) {
    this.pendingDeleteEntry.set(entry);
    this.activeModal.set('delete-entry');
  }

  confirmDeleteEntry() {
    const entry = this.pendingDeleteEntry();
    if (!entry) {
      return;
    }

    this.entryService.deleteEntry(
      entry._id,
      (message) => {
        this.entryInfo.set(message);
        this.closeModal();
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
        this.closeModal();
        this.messageContent = '';
        this.closeMessage = false;
        this.fetchEntries();
        this.fetchMessages(entryId);
      },
      () => this.entryInfo.set('Błąd dodawania wiadomości'),
    );
  }

  openAddEntryModal() {
    this.title = '';
    this.description = '';
    this.category = 'other';
    this.status = 'in_progress';
    this.activeModal.set('add-entry');
  }

  openMessageModal() {
    this.messageContent = '';
    this.closeMessage = false;
    this.activeModal.set('add-message');
  }

  closeModal() {
    this.activeModal.set(null);
    this.pendingDeleteEntry.set(null);
  }

  @HostListener('document:keydown.escape')
  handleEscape() {
    if (!this.activeModal()) {
      return;
    }

    this.editingEntryId.set(null);
    this.closeModal();
  }

  categoryLabel(category: EntryCategory): string {
    const labels: Record<EntryCategory, string> = {
      technical: 'Problem techniczny',
      account: 'Konto',
      billing: 'Płatności',
      other: 'Inne',
    };

    return labels[category];
  }

  statusLabel(status: EntryStatus): string {
    return status === 'in_progress' ? 'W toku' : 'Zamknięty';
  }
}
