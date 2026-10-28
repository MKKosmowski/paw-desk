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

type ModalType =
  | 'add-entry'
  | 'edit-entry'
  | 'add-message'
  | 'edit-message'
  | 'delete-entry'
  | null;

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
  category: EntryCategory = 'angular';
  entryInfo = signal<string>('');
  entries = signal<EntryData[]>([]);
  editingEntryId = signal<string | null>(null);
  editTitle = '';
  editDescription = '';
  editCategory: EntryCategory = 'angular';
  editStatus: EntryStatus = 'open';
  selectedEntryId = signal<string | null>(null);
  selectedEntry = computed(() =>
    this.entries().find((entry) => entry._id === this.selectedEntryId()) ?? null,
  );
  messages = signal<EntryMessage[]>([]);
  editingMessageId = signal<string | null>(null);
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
    this.editStatus = entry.status === 'closed' ? 'closed' : 'open';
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

    const shouldCloseEntry = this.canCloseEntry() && this.closeMessage;

    this.entryService.addMessage(
      entryId,
      this.messageContent,
      shouldCloseEntry,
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

  editMessage(message: EntryMessage) {
    this.editingMessageId.set(message._id);
    this.messageContent = message.content;
    this.activeModal.set('edit-message');
  }

  updateMessage() {
    const entryId = this.selectedEntryId();
    const messageId = this.editingMessageId();
    if (!entryId || !messageId) {
      return;
    }

    this.entryService.updateMessage(
      entryId,
      messageId,
      this.messageContent,
      (message) => {
        this.entryInfo.set(message);
        this.closeModal();
        this.fetchMessages(entryId);
      },
      () => this.entryInfo.set('Błąd aktualizacji wiadomości'),
    );
  }

  deleteMessage(message: EntryMessage) {
    const entryId = this.selectedEntryId();
    if (!entryId) {
      return;
    }

    this.entryService.deleteMessage(
      entryId,
      message._id,
      (responseMessage) => {
        this.entryInfo.set(responseMessage);
        this.fetchMessages(entryId);
      },
      () => this.entryInfo.set('Błąd usuwania wiadomości'),
    );
  }

  openAddEntryModal() {
    this.title = '';
    this.description = '';
    this.category = 'other';
    this.activeModal.set('add-entry');
  }

  openMessageModal(entry?: EntryData) {
    const entryId = entry ? entry._id : this.selectedEntryId();
    if (!entryId) {
      return;
    }

    this.selectedEntryId.set(entryId);
    if (entry) {
      this.fetchMessages(entryId);
    }

    this.messageContent = '';
    this.closeMessage = false;
    this.activeModal.set('add-message');
  }

  canManageEntry(entry: EntryData | null | undefined): boolean {
    return (
      !!entry &&
      (this.userService.currentUser()?.role === 'admin' ||
        entry.userId === this.userService.currentUser()?.id)
    );
  }

  canManageMessage(message: EntryMessage): boolean {
    return (
      this.userService.currentUser()?.role === 'admin' ||
      message.userId === this.userService.currentUser()?.id
    );
  }

  canCloseEntry(): boolean {
    const entry = this.selectedEntry();
    return this.canManageEntry(entry) && !!entry && entry.status !== 'closed';
  }

  closeEntry(entry: EntryData) {
    if (!this.canManageEntry(entry)) {
      return;
    }

    this.entryService.updateEntry(
      entry._id,
      entry.title,
      entry.description,
      entry.category,
      'closed',
      (message) => {
        this.entryInfo.set(message);
        this.fetchEntries();
        if (this.selectedEntryId() === entry._id) {
          this.fetchMessages(entry._id);
        }
      },
      () => this.entryInfo.set('Błąd zamykania zgłoszenia'),
    );
  }

  closeModal() {
    this.activeModal.set(null);
    this.pendingDeleteEntry.set(null);
    this.editingMessageId.set(null);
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
      kotlin: 'Kotlin',
      xaml: 'XAML',
      angular: 'Angular',
      express: 'Express',
      wpf: 'WPF',
      csharp: 'C#',
      theory: 'Teoria',
      technical: 'Problem techniczny',
      account: 'Konto',
      billing: 'Płatności',
      other: 'Inne',
    };

    return labels[category];
  }

  statusLabel(status: EntryStatus): string {
    return status === 'closed' ? 'Zamknięty' : 'Otwarty';
  }
}
