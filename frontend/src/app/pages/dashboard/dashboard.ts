import { Component, computed, HostListener, inject, OnInit, signal, ViewEncapsulation } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import {
  Entry as EntryData,
  EntryCategory,
  EntryFormData,
  EntryMessage,
  FormErrorField,
  FormErrors,
} from '../../../models/entry';
import { Entry } from '../../services/entry';
import { User } from '../../services/user';
import { EntryCardComponent } from '../../components/entry-card/entry-card';
import { MessagesPanelComponent } from '../../components/messages-panel/messages-panel';
import { EntryFormModalComponent } from '../../components/entry-form-modal/entry-form-modal';
import { MessageFormModalComponent } from '../../components/message-form-modal/message-form-modal';
import { ConfirmDialogComponent } from '../../components/confirm-dialog/confirm-dialog';
import { CategoryManagementComponent } from '../../components/category-management/category-management';
import { UserManagementComponent } from '../../components/user-management/user-management';

type ModalType =
  | 'add-entry'
  | 'edit-entry'
  | 'add-message'
  | 'edit-message'
  | 'delete-entry'
  | null;

type EntryScope = 'all' | 'mine';
type AdminView = 'menu' | 'entries' | 'users' | 'categories';

@Component({
  selector: 'app-dashboard',
  imports: [
    CommonModule,
    EntryCardComponent,
    MessagesPanelComponent,
    EntryFormModalComponent,
    MessageFormModalComponent,
    ConfirmDialogComponent,
    CategoryManagementComponent,
    UserManagementComponent,
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
  // style dashboardu mają działać też w komponentach potomnych
  encapsulation: ViewEncapsulation.None,
})
export class Dashboard implements OnInit {
  info = signal<string>('');
  router = inject(Router);
  userService = inject(User);
  entryService = inject(Entry);
  isAdmin = computed(() => this.userService.currentUser()?.role === 'admin');
  adminView = signal<AdminView>('menu');

  entryInfo = signal<string>('');
  entries = signal<EntryData[]>([]);
  entryScope = signal<EntryScope>('mine');
  displayedEntries = computed(() => {
    if (this.entryScope() === 'all') {
      return this.entries();
    }

    const userId = this.userService.currentUser()?.id;
    return this.entries().filter((entry) => entry.userId === userId);
  });
  editingEntry = signal<EntryData | null>(null);
  selectedEntryId = signal<string | null>(null);
  selectedEntry = computed(() =>
    this.entries().find((entry) => entry._id === this.selectedEntryId()) ?? null,
  );
  messages = signal<EntryMessage[]>([]);
  editingMessage = signal<EntryMessage | null>(null);
  activeModal = signal<ModalType>(null);
  pendingDeleteEntry = signal<EntryData | null>(null);
  formErrors = signal<FormErrors>({});
  entryInfoIsError = signal<boolean>(false);

  ngOnInit() {
    const currentUser = this.userService.currentUser();
    this.info.set(currentUser ? `Witaj ${currentUser.firstname} ${currentUser.lastname}` : '');
    if (!this.isAdmin()) {
      this.fetchEntries();
    }
  }

  openAdminView(view: Exclude<AdminView, 'menu'>) {
    this.adminView.set(view);
    if (view === 'entries') {
      this.fetchEntries();
    }
  }

  showAdminMenu() {
    this.adminView.set('menu');
  }

  logout() {
    this.userService.logout(
      () => this.router.navigate(['/']),
      () => this.info.set('Błąd wylogowania'),
    );
  }

  saveEntry(data: EntryFormData) {
    if (this.editingEntry()) {
      this.updateEntry(data);
    } else {
      this.addEntry(data);
    }
  }

  addEntry(data: EntryFormData) {
    if (!this.validateEntryForm(data) || !this.isEntryCategory(data.category)) {
      return;
    }

    this.entryService.addEntry(
      data.title,
      data.description,
      data.category,
      (message) => {
        this.showInfo(message);
        this.closeModal();
        this.fetchEntries();
      },
      (message) => this.showError(message || 'Błąd dodawania'),
    );
  }

  fetchEntries() {
    this.entryService.getEntries(
      (entries) => this.entries.set(entries),
      (message) => this.showError(message || 'Błąd pobierania'),
    );
  }

  setEntryScope(scope: EntryScope) {
    this.entryScope.set(scope);
    this.selectedEntryId.set(null);
    this.messages.set([]);
  }

  editEntry(entry: EntryData) {
    this.editingEntry.set(entry);
    this.formErrors.set({});
    this.activeModal.set('edit-entry');
  }

  updateEntry(data: EntryFormData) {
    const entry = this.editingEntry();
    if (!entry) {
      return;
    }

    if (!this.validateEntryForm(data) || !this.isEntryCategory(data.category)) {
      return;
    }

    this.entryService.updateEntry(
      entry._id,
      data.title,
      data.description,
      data.category,
      data.status,
      (message) => {
        this.showInfo(message);
        this.closeModal();
        this.fetchEntries();
      },
      (message) => this.showError(message || 'Błąd aktualizacji'),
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
        this.showInfo(message);
        this.closeModal();
        this.fetchEntries();
      },
      (message) => this.showError(message || 'Błąd usuwania'),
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
      (message) => this.showError(message || 'Błąd pobierania wiadomości'),
    );
  }

  saveMessage(content: string, closeEntry: boolean) {
    if (this.editingMessage()) {
      this.updateMessage(content);
    } else {
      this.addMessage(content, closeEntry);
    }
  }

  addMessage(content: string, closeEntry: boolean) {
    const entryId = this.selectedEntryId();
    if (!entryId) {
      return;
    }

    if (!this.validateMessageForm(content)) {
      return;
    }

    const shouldCloseEntry = this.canCloseEntry() && closeEntry;

    this.entryService.addMessage(
      entryId,
      content,
      shouldCloseEntry,
      (message) => {
        this.showInfo(message);
        this.closeModal();
        this.fetchEntries();
        this.fetchMessages(entryId);
      },
      (message) => this.showError(message || 'Błąd dodawania wiadomości'),
    );
  }

  editMessage(message: EntryMessage) {
    this.editingMessage.set(message);
    this.formErrors.set({});
    this.activeModal.set('edit-message');
  }

  updateMessage(content: string) {
    const entryId = this.selectedEntryId();
    const message = this.editingMessage();
    if (!entryId || !message) {
      return;
    }

    if (!this.validateMessageForm(content)) {
      return;
    }

    this.entryService.updateMessage(
      entryId,
      message._id,
      content,
      (responseMessage) => {
        this.showInfo(responseMessage);
        this.closeModal();
        this.fetchMessages(entryId);
      },
      (message) => this.showError(message || 'Błąd aktualizacji wiadomości'),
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
        this.showInfo(responseMessage);
        this.fetchMessages(entryId);
      },
      (message) => this.showError(message || 'Błąd usuwania wiadomości'),
    );
  }

  openAddEntryModal() {
    this.editingEntry.set(null);
    this.formErrors.set({});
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

    this.editingMessage.set(null);
    this.formErrors.set({});
    this.activeModal.set('add-message');
  }

  canManageEntry(entry: EntryData | null | undefined): boolean {
    return (
      !!entry &&
      (this.userService.currentUser()?.role === 'admin' ||
        entry.userId === this.userService.currentUser()?.id)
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
        this.showInfo(message);
        this.fetchEntries();
        if (this.selectedEntryId() === entry._id) {
          this.fetchMessages(entry._id);
        }
      },
      (message) => this.showError(message || 'Błąd zamykania zgłoszenia'),
    );
  }

  closeModal() {
    this.activeModal.set(null);
    this.pendingDeleteEntry.set(null);
    this.editingEntry.set(null);
    this.editingMessage.set(null);
    this.formErrors.set({});
  }

  clearFormError(field: FormErrorField) {
    if (!this.formErrors()[field]) {
      return;
    }

    const errors = { ...this.formErrors() };
    delete errors[field];
    this.formErrors.set(errors);
  }

  private showInfo(message: string) {
    this.entryInfo.set(message);
    this.entryInfoIsError.set(false);
  }

  private showError(message: string) {
    this.entryInfo.set(message);
    this.entryInfoIsError.set(true);
  }

  private validateEntryForm(data: EntryFormData): boolean {
    const errors: FormErrors = {};
    const trimmedTitle = data.title.trim();

    if (this.isBlank(data.title)) {
      errors.title = 'Tytuł zgłoszenia jest wymagany.';
    } else if (trimmedTitle.length > 120) {
      errors.title = 'Tytuł zgłoszenia może mieć maksymalnie 120 znaków.';
    }

    if (this.isBlank(data.description)) {
      errors.description = 'Opis problemu jest wymagany.';
    }

    if (!this.isEntryCategory(data.category)) {
      errors.category = 'Kategoria zgłoszenia jest wymagana.';
    }

    this.formErrors.set(errors);
    return Object.keys(errors).length === 0;
  }

  private isEntryCategory(category: EntryCategory | ''): category is EntryCategory {
    return category !== '';
  }

  private validateMessageForm(content: string): boolean {
    const errors: FormErrors = {};
    const trimmedMessage = content.trim();

    if (this.isBlank(content)) {
      errors.message = 'Treść wiadomości jest wymagana.';
    } else if (trimmedMessage.length > 2000) {
      errors.message = 'Wiadomość może mieć maksymalnie 2000 znaków.';
    }

    this.formErrors.set(errors);
    return Object.keys(errors).length === 0;
  }

  private isBlank(value: string): boolean {
    return !/[^\s\u200B\uFEFF]/u.test(value);
  }

  @HostListener('document:keydown.escape')
  handleEscape() {
    if (!this.activeModal()) {
      return;
    }

    this.closeModal();
  }
}
