import { ActivatedRoute, Router } from '@angular/router';
import {
  Component,
  computed,
  HostListener,
  inject,
  OnInit,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  Entry as EntryData,
  EntryCategory,
  EntryFormData,
  EntryMessage,
  EntrySort,
  EntrySortOrder,
  EntryStatus,
  FormErrorField,
  FormErrors,
} from '../../../models/entry';
import { Category as CategoryData } from '../../../models/category';
import { Entry } from '../../services/entry';
import { Category } from '../../services/category';
import { User } from '../../services/user';
import { EntryCardComponent } from '../../components/entry-card/entry-card';
import { MessagesPanelComponent } from '../../components/messages-panel/messages-panel';
import { EntryFormModalComponent } from '../../components/entry-form-modal/entry-form-modal';
import { MessageFormModalComponent } from '../../components/message-form-modal/message-form-modal';
import { ConfirmDialogComponent } from '../../components/confirm-dialog/confirm-dialog';
import { ActivityLogComponent } from '../../components/activity-log/activity-log';
import { CategoryManagementComponent } from '../../components/category-management/category-management';
import { UserManagementComponent } from '../../components/user-management/user-management';

type ModalType =
  'add-entry' | 'edit-entry' | 'add-message' | 'edit-message' | 'delete-entry' | null;

type EntryScope = 'all' | 'mine';
type AdminView = 'menu' | 'entries' | 'users' | 'categories' | 'logs';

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
    ActivityLogComponent,
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
  // style dashboardu mają działać też w komponentach potomnych
  encapsulation: ViewEncapsulation.None,
})
export class Dashboard implements OnInit {
  info = signal<string>('');
  router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  userService = inject(User);
  entryService = inject(Entry);
  categoryService = inject(Category);
  isAdmin = computed(() => this.userService.currentUser()?.role === 'admin');
  adminView = signal<AdminView>('menu');
  passwordRequestCount = signal(0);

  entryInfo = signal<string>('');
  entries = signal<EntryData[]>([]);
  categories = signal<CategoryData[]>([]);
  entryScope = signal<EntryScope>('mine');
  selectedCategory = signal('');
  selectedStatus = signal<EntryStatus | ''>('');
  selectedSort = signal<EntrySort>('createdAt');
  selectedOrder = signal<EntrySortOrder>('desc');
  currentPage = signal(1);
  totalPages = signal(0);
  totalEntries = signal(0);
  readonly pageSize = 10;
  displayedEntries = computed(() => {
    if (this.entryScope() === 'all') {
      return this.entries();
    }

    const userId = this.userService.currentUser()?.id;
    return this.entries().filter((entry) => entry.userId === userId);
  });
  editingEntry = signal<EntryData | null>(null);
  selectedEntryId = signal<string | null>(null);
  selectedEntry = computed(
    () => this.entries().find((entry) => entry._id === this.selectedEntryId()) ?? null,
  );
  messages = signal<EntryMessage[]>([]);
  editingMessage = signal<EntryMessage | null>(null);
  activeModal = signal<ModalType>(null);
  pendingDeleteEntry = signal<EntryData | null>(null);
  formErrors = signal<FormErrors>({});
  entryInfoIsError = signal<boolean>(false);

  ngOnInit() {
    this.route.queryParamMap.subscribe((params) => {
      if (this.isAdmin() && params.get('adminView') === 'menu') {
        this.adminView.set('menu');
        this.fetchPasswordRequestCount();
      }
    });

    const currentUser = this.userService.currentUser();
    this.info.set(currentUser ? `Witaj ${currentUser.firstname} ${currentUser.lastname}` : '');
    this.fetchCategories();
    if (!this.isAdmin()) {
      this.fetchEntries();
    } else {
      this.fetchPasswordRequestCount();
    }
  }

  openAdminView(view: Exclude<AdminView, 'menu'>) {
    this.adminView.set(view);
    this.router.navigate([], { queryParams: { adminView: null }, replaceUrl: true });
    if (view === 'entries') {
      this.entryScope.set('all');
      this.currentPage.set(1);
      this.fetchEntries();
    }
  }

  showAdminMenu() {
    this.adminView.set('menu');
    this.fetchPasswordRequestCount();
  }

  fetchPasswordRequestCount() {
    this.userService.getUsers(
      { page: 1, limit: 1, sort: 'login', order: 'asc', passwordRequest: true },
      (response) => this.passwordRequestCount.set(response.pagination.total),
      () => this.passwordRequestCount.set(0),
    );
  }

  logout() {
    this.userService.logout(
      () => this.router.navigate(['/login']),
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
      (message, id) => this.saveEntryImage(id, data, message),
      (message) => this.showError(message || 'Błąd dodawania'),
    );
  }

  fetchEntries() {
    this.entryService.getEntries(
      {
        page: this.currentPage(),
        limit: this.pageSize,
        sort: this.selectedSort(),
        order: this.selectedOrder(),
        category: this.selectedCategory() || undefined,
        status: this.selectedStatus() || undefined,
        scope: this.entryScope(),
      },
      (response) => {
        this.entries.set(response.entries);
        this.totalEntries.set(response.pagination.total);
        this.totalPages.set(response.pagination.totalPages);
      },
      (message) => this.showError(message || 'Błąd pobierania'),
    );
  }

  setEntryScope(scope: EntryScope) {
    this.entryScope.set(scope);
    this.currentPage.set(1);
    this.selectedEntryId.set(null);
    this.messages.set([]);
    this.fetchEntries();
  }

  setCategory(category: string) {
    this.selectedCategory.set(category);
    this.currentPage.set(1);
    this.fetchEntries();
  }

  setStatus(status: string) {
    if (status !== '' && status !== 'open' && status !== 'in_progress' && status !== 'closed') {
      return;
    }

    this.selectedStatus.set(status);
    this.currentPage.set(1);
    this.fetchEntries();
  }

  setSort(sort: string) {
    if (sort !== 'createdAt' && sort !== 'title' && sort !== 'status' && sort !== 'category') {
      return;
    }

    this.selectedSort.set(sort);
    this.currentPage.set(1);
    this.fetchEntries();
  }

  setOrder(order: string) {
    if (order !== 'asc' && order !== 'desc') {
      return;
    }

    this.selectedOrder.set(order);
    this.currentPage.set(1);
    this.fetchEntries();
  }

  goToPage(page: number) {
    if (page < 1 || (this.totalPages() > 0 && page > this.totalPages())) {
      return;
    }

    this.currentPage.set(page);
    this.selectedEntryId.set(null);
    this.messages.set([]);
    this.fetchEntries();
  }

  fetchCategories() {
    this.categoryService.getAvailableCategories(
      (categories) => this.categories.set(categories),
      (message) => this.showError(message || 'Błąd pobierania kategorii'),
    );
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
      (message) => this.saveEntryImage(entry._id, data, message),
      (message) => this.showError(message || 'Błąd aktualizacji'),
    );
  }

  // Obraz wysyłamy osobnym żądaniem dopiero po zapisaniu wpisu.
  private saveEntryImage(id: string, data: EntryFormData, entryMessage: string) {
    const done = (imageError?: string) => {
      if (imageError === undefined) {
        this.showInfo(entryMessage);
      } else {
        this.showError(
          `${entryMessage}, ale nie udało się zapisać obrazu: ${imageError || 'błąd serwera'}`,
        );
      }
      this.closeModal();
      this.fetchEntries();
    };

    if (data.imageFile) {
      this.entryService.uploadEntryImage(
        id,
        data.imageFile,
        () => done(),
        (message) => done(message),
      );
    } else if (data.removeImage) {
      this.entryService.deleteEntryImage(
        id,
        () => done(),
        (message) => done(message),
      );
    } else {
      done();
    }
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
