export type EntryCategory =
  | 'kotlin'
  | 'xaml'
  | 'angular'
  | 'express'
  | 'wpf'
  | 'csharp'
  | 'theory'
  | 'technical'
  | 'account'
  | 'billing'
  | 'other';
export type EntryStatus = 'open' | 'closed';

export interface Entry {
  _id: string;
  userId: string;
  title: string;
  description: string;
  category: EntryCategory;
  status: EntryStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface EntryFormData {
  title: string;
  description: string;
  category: EntryCategory | '';
  status: EntryStatus;
}

export type FormErrorField = 'title' | 'description' | 'category' | 'message';
export type FormErrors = Partial<Record<FormErrorField, string>>;

export interface AddEntryResponse {
  message: string;
}

export interface EntryMutationResponse {
  message: string;
}

export interface EntriesResponse {
  entries: Entry[];
}

export interface EntryMessage {
  _id: string;
  entryId: string;
  userId: string;
  content: string;
  isEntryAuthor: boolean;
  authorName: string;
  createdAt: string;
}

export interface MessagesResponse {
  messages: EntryMessage[];
}
