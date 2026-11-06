import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import {
  AuthResponse,
  AdminUserData,
  LoginData,
  MessageResponse,
  RegistrationData,
  SessionResponse,
  User as UserData,
  UserMutationResponse,
  UsersResponse,
} from '../../models/user';

const API_URL = `http://${window.location.hostname}:3000`;

@Injectable({
  providedIn: 'root',
})
export class User {
  private readonly currentUserSignal = signal<UserData | null>(null);
  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly loggedIn = computed(() => this.currentUser() !== null);

  private readonly httpClient = inject(HttpClient);

  login(credentials: LoginData, onSuccess: () => void, onError: (message: string) => void): void {
    this.httpClient
      .post<AuthResponse>(`${API_URL}/api/login`, credentials, { withCredentials: true })
      .subscribe({
        next: (response) => {
          this.currentUserSignal.set(response.user);
          onSuccess();
        },
        error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
      });
  }

  register(
    data: RegistrationData,
    onSuccess: (message: string) => void,
    onError: (message: string) => void,
  ): void {
    this.httpClient.post<MessageResponse>(`${API_URL}/api/registration`, data).subscribe({
      next: (response) => onSuccess(response.message),
      error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
    });
  }

  logout(onSuccess: () => void, onError: () => void): void {
    this.httpClient
      .post<MessageResponse>(`${API_URL}/api/logout`, {}, { withCredentials: true })
      .subscribe({
        next: () => {
          this.currentUserSignal.set(null);
          onSuccess();
        },
        error: () => onError(),
      });
  }

  checkSession(): Promise<boolean> {
    return new Promise((resolve) => {
      this.httpClient
        .get<SessionResponse>(`${API_URL}/check`, { withCredentials: true })
        .subscribe({
          next: (response) => {
            this.currentUserSignal.set(response.signedIn ? response.user : null);
            resolve(response.signedIn);
          },
          error: () => {
            this.currentUserSignal.set(null);
            resolve(false);
          },
        });
    });
  }

  getUsers(
    onSuccess: (users: UserData[]) => void,
    onError: (message: string) => void,
  ): void {
    this.httpClient
      .get<UsersResponse>(`${API_URL}/api/admin/users`, { withCredentials: true })
      .subscribe({
        next: (response) => onSuccess(response.users),
        error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
      });
  }

  addUser(
    data: AdminUserData,
    onSuccess: (message: string) => void,
    onError: (message: string) => void,
  ): void {
    this.httpClient
      .post<UserMutationResponse>(`${API_URL}/api/admin/users`, data, { withCredentials: true })
      .subscribe({
        next: (response) => onSuccess(response.message),
        error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
      });
  }

  updateUser(
    id: string,
    data: AdminUserData,
    onSuccess: (message: string) => void,
    onError: (message: string) => void,
  ): void {
    this.httpClient
      .put<UserMutationResponse>(`${API_URL}/api/admin/users/${id}`, data, { withCredentials: true })
      .subscribe({
        next: (response) => onSuccess(response.message),
        error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
      });
  }

  deleteUser(
    id: string,
    onSuccess: (message: string) => void,
    onError: (message: string) => void,
  ): void {
    this.httpClient
      .delete<MessageResponse>(`${API_URL}/api/admin/users/${id}`, { withCredentials: true })
      .subscribe({
        next: (response) => onSuccess(response.message),
        error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
      });
  }

  private getErrorMessage(error: HttpErrorResponse): string {
    switch (error.status) {
      case 0:
        return 'Brak połączenia z serwerem';
      case 429:
        return 'Zbyt wiele zapytań. Spróbuj ponownie później.';
      default:
        return error.error?.message ?? 'Nieznany błąd';
    }
  }
}
