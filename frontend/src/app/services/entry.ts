import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  AddEntryResponse,
  EntryStatus,
  EntriesResponse,
  EntryMessage,
  Entry as EntryData,
  EntryCategory,
  EntryMutationResponse,
  MessagesResponse,
  EntryQuery,
} from '../../models/entry';

const API_URL = `http://${window.location.hostname}:3000`;

@Injectable({
  providedIn: 'root',
})
export class Entry {
  private readonly httpClient = inject(HttpClient);

  addEntry(
    title: string,
    description: string,
    category: EntryCategory,
    onSuccess: (message: string) => void,
    onError: (message: string) => void,
  ): void {
    this.httpClient
      .post<AddEntryResponse>(
        `${API_URL}/api/entry`,
        { title, description, category },
        { withCredentials: true },
      )
      .subscribe({
        next: (response) => onSuccess(response.message),
        error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
      });
  }

  getEntries(
    query: EntryQuery,
    onSuccess: (response: EntriesResponse) => void,
    onError: (message: string) => void,
  ): void {
    let params = new HttpParams()
      .set('page', query.page)
      .set('limit', query.limit)
      .set('sort', query.sort)
      .set('order', query.order);

    if (query.category) {
      params = params.set('category', query.category);
    }
    if (query.status) {
      params = params.set('status', query.status);
    }
    params = params.set('scope', query.scope);

    this.httpClient
      .get<EntriesResponse>(`${API_URL}/api/entries/`, {
        params,
        withCredentials: true,
      })
      .subscribe({
        next: (response) => onSuccess(response),
        error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
      });
  }

  updateEntry(
    id: string,
    title: string,
    description: string,
    category: EntryCategory,
    status: EntryStatus,
    onSuccess: (message: string) => void,
    onError: (message: string) => void,
  ): void {
    this.httpClient
      .put<EntryMutationResponse>(
        `${API_URL}/api/entry/${id}`,
        { title, description, category, status },
        { withCredentials: true },
      )
      .subscribe({
        next: (response) => onSuccess(response.message),
        error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
      });
  }

  deleteEntry(
    id: string,
    onSuccess: (message: string) => void,
    onError: (message: string) => void,
  ): void {
    this.httpClient
      .delete<EntryMutationResponse>(`${API_URL}/api/entry/${id}`, { withCredentials: true })
      .subscribe({
        next: (response) => onSuccess(response.message),
        error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
      });
  }

  getMessages(
    entryId: string,
    onSuccess: (messages: EntryMessage[]) => void,
    onError: (message: string) => void,
  ): void {
    this.httpClient
      .get<MessagesResponse>(`${API_URL}/api/entry/${entryId}/messages`, {
        withCredentials: true,
      })
      .subscribe({
        next: (response) => onSuccess(response.messages),
        error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
      });
  }

  addMessage(
    entryId: string,
    content: string,
    closeEntry: boolean,
    onSuccess: (message: string) => void,
    onError: (message: string) => void,
  ): void {
    this.httpClient
      .post<EntryMutationResponse>(
        `${API_URL}/api/entry/${entryId}/messages`,
        {content, closeEntry},
        {withCredentials: true},
      )
      .subscribe({
        next: (response) => onSuccess(response.message),
        error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
      });
  }

  updateMessage(
    entryId: string,
    messageId: string,
    content: string,
    onSuccess: (message: string) => void,
    onError: (message: string) => void,
  ): void {
    this.httpClient
      .put<EntryMutationResponse>(
        `${API_URL}/api/entry/${entryId}/messages/${messageId}`,
        {content},
        {withCredentials: true},
      )
      .subscribe({
        next: (response) => onSuccess(response.message),
        error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
      });
  }

  deleteMessage(
    entryId: string,
    messageId: string,
    onSuccess: (message: string) => void,
    onError: (message: string) => void,
  ): void {
    this.httpClient
      .delete<EntryMutationResponse>(
        `${API_URL}/api/entry/${entryId}/messages/${messageId}`,
        {withCredentials: true},
      )
      .subscribe({
        next: (response) => onSuccess(response.message),
        error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
      });
  }

  private getErrorMessage(error: HttpErrorResponse): string {
    switch (error.status) {
      case 0:
        return 'Brak połączenia z serwerem';
      case 401:
        return 'Musisz być zalogowany';
      case 403:
        return 'Brak uprawnień';
      case 404:
        return 'Nie znaleziono';
      case 429:
        return 'Zbyt wiele zapytań. Spróbuj ponownie później.';
      default:
        return error.error?.message ?? '';
    }
  }
}
