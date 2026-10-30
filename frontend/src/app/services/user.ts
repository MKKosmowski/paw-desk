import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import {
  AuthResponse,
  LoginData,
  MessageResponse,
  RegistrationData,
  SessionResponse,
  User as UserData,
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
