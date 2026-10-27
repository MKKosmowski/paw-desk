import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  AddEntryResponse,
  EntriesResponse,
  Entry as EntryData,
  EntryCategory,
  EntryMutationResponse,
} from '../../models/entry';

const API_URL = 'http://localhost:3000';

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
    onSuccess: (message: string) => void,
    onError: () => void,
  ): void {
    this.httpClient
      .put<EntryMutationResponse>(
        `${API_URL}/api/entry/${id}`,
        { title, description, category },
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
}
