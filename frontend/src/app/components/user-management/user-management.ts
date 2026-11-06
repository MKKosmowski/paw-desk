import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { AdminUserData, User as UserData, UserRole } from '../../../models/user';
import { User } from '../../services/user';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-user-management',
  imports: [CommonModule, FormsModule, ConfirmDialogComponent],
  templateUrl: './user-management.html',
  styleUrl: './user-management.css',
})
export class UserManagementComponent implements OnInit {
  private readonly userService = inject(User);

  readonly back = output<void>();
  readonly users = signal<UserData[]>([]);
  readonly info = signal('');
  readonly infoIsError = signal(false);
  readonly formError = signal('');
  readonly isEditorOpen = signal(false);
  readonly editingUser = signal<UserData | null>(null);
  readonly pendingDelete = signal<UserData | null>(null);

  firstname = '';
  lastname = '';
  login = '';
  password = '';
  role: UserRole = 'user';

  ngOnInit() {
    this.fetchUsers();
  }

  fetchUsers() {
    this.userService.getUsers(
      (users) => this.users.set(users),
      (message) => this.showError(message || 'Błąd pobierania użytkowników'),
    );
  }

  openCreate() {
    this.editingUser.set(null);
    this.firstname = '';
    this.lastname = '';
    this.login = '';
    this.password = '';
    this.role = 'user';
    this.formError.set('');
    this.isEditorOpen.set(true);
  }

  openEdit(user: UserData) {
    this.editingUser.set(user);
    this.firstname = user.firstname;
    this.lastname = user.lastname;
    this.login = user.login;
    this.password = '';
    this.role = user.role;
    this.formError.set('');
    this.isEditorOpen.set(true);
  }

  closeEditor() {
    this.isEditorOpen.set(false);
    this.editingUser.set(null);
    this.formError.set('');
  }

  submit() {
    const data = this.getFormData();
    const error = this.validateForm(data);
    if (error) {
      this.formError.set(error);
      return;
    }

    const user = this.editingUser();
    if (user) {
      this.userService.updateUser(
        user.id,
        data,
        (message) => this.handleMutationSuccess(message),
        (message) => this.showError(message || 'Błąd aktualizacji użytkownika'),
      );
      return;
    }

    this.userService.addUser(
      data,
      (message) => this.handleMutationSuccess(message),
      (message) => this.showError(message || 'Błąd dodawania użytkownika'),
    );
  }

  requestDelete(user: UserData) {
    this.pendingDelete.set(user);
  }

  confirmDelete() {
    const user = this.pendingDelete();
    if (!user) {
      return;
    }

    this.userService.deleteUser(
      user.id,
      (message) => {
        this.pendingDelete.set(null);
        this.showInfo(message);
        this.fetchUsers();
      },
      (message) => this.showError(message || 'Błąd usuwania użytkownika'),
    );
  }

  cancelDelete() {
    this.pendingDelete.set(null);
  }

  private getFormData(): AdminUserData {
    return {
      firstname: this.firstname.trim(),
      lastname: this.lastname.trim(),
      login: this.login.trim(),
      password: this.password,
      role: this.role,
    };
  }

  private validateForm(data: AdminUserData): string {
    if (
      !this.editingUser() &&
      !data.firstname &&
      !data.lastname &&
      !data.login &&
      !data.password
    ) {
      return 'Imię, nazwisko, login i hasło są wymagane.';
    }
    if (!data.firstname || !data.lastname || !data.login) {
      return 'Imię, nazwisko i login są wymagane.';
    }
    if (data.firstname.length > 100 || data.lastname.length > 100 || data.login.length > 100) {
      return 'Imię, nazwisko i login mogą mieć maksymalnie 100 znaków.';
    }
    if (!this.editingUser() && !data.password) {
      return 'Hasło jest wymagane.';
    }
    if (data.password && data.password.length < 6) {
      return 'Hasło musi mieć co najmniej 6 znaków.';
    }
    return '';
  }

  private handleMutationSuccess(message: string) {
    this.closeEditor();
    this.showInfo(message);
    this.fetchUsers();
  }

  private showInfo(message: string) {
    this.info.set(message);
    this.infoIsError.set(false);
  }

  private showError(message: string) {
    this.info.set(message);
    this.infoIsError.set(true);
  }
}
