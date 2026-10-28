import { HttpClient } from '@angular/common/http';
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
    onError: () => void,
  ): void {
    this.httpClient
      .post<AddEntryResponse>(
        `${API_URL}/api/entry`,
        { title, description, category },
        { withCredentials: true },
      )
      .subscribe({
        next: (response) => onSuccess(response.message),
        error: () => onError(),
      });
  }

  getEntries(onSuccess: (entries: EntryData[]) => void, onError: () => void): void {
    this.httpClient
      .get<EntriesResponse>(`${API_URL}/api/entries/`, { withCredentials: true })
      .subscribe({
        next: (response) => onSuccess(response.entries),
        error: () => onError(),
      });
  }

  updateEntry(
    id: string,
    title: string,
    description: string,
    category: EntryCategory,
    status: EntryStatus,
    onSuccess: (message: string) => void,
    onError: () => void,
  ): void {
    this.httpClient
      .put<EntryMutationResponse>(
        `${API_URL}/api/entry/${id}`,
        { title, description, category, status },
        { withCredentials: true },
      )
      .subscribe({
        next: (response) => onSuccess(response.message),
        error: () => onError(),
      });
  }

  deleteEntry(id: string, onSuccess: (message: string) => void, onError: () => void): void {
    this.httpClient
      .delete<EntryMutationResponse>(`${API_URL}/api/entry/${id}`, { withCredentials: true })
      .subscribe({
        next: (response) => onSuccess(response.message),
        error: () => onError(),
      });
  }

  getMessages(
    entryId: string,
    onSuccess: (messages: EntryMessage[]) => void,
    onError: () => void,
  ): void {
    this.httpClient
      .get<MessagesResponse>(`${API_URL}/api/entry/${entryId}/messages`, {
        withCredentials: true,
      })
      .subscribe({
        next: (response) => onSuccess(response.messages),
        error: () => onError(),
      });
  }

  addMessage(
    entryId: string,
    content: string,
    closeEntry: boolean,
    onSuccess: (message: string) => void,
    onError: () => void,
  ): void {
    this.httpClient
      .post<EntryMutationResponse>(
        `${API_URL}/api/entry/${entryId}/messages`,
        {content, closeEntry},
        {withCredentials: true},
      )
      .subscribe({
        next: (response) => onSuccess(response.message),
        error: () => onError(),
      });
  }

  updateMessage(
    entryId: string,
    messageId: string,
    content: string,
    onSuccess: (message: string) => void,
    onError: () => void,
  ): void {
    this.httpClient
      .put<EntryMutationResponse>(
        `${API_URL}/api/entry/${entryId}/messages/${messageId}`,
        {content},
        {withCredentials: true},
      )
      .subscribe({
        next: (response) => onSuccess(response.message),
        error: () => onError(),
      });
  }

  deleteMessage(
    entryId: string,
    messageId: string,
    onSuccess: (message: string) => void,
    onError: () => void,
  ): void {
    this.httpClient
      .delete<EntryMutationResponse>(
        `${API_URL}/api/entry/${entryId}/messages/${messageId}`,
        {withCredentials: true},
      )
      .subscribe({
        next: (response) => onSuccess(response.message),
        error: () => onError(),
      });
  }
}
