export type EntryCategory = 'technical' | 'account' | 'billing' | 'other';
export type EntryStatus = 'new' | 'in_progress' | 'closed';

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

export interface AddEntryResponse {
  message: string;
}

export interface EntryMutationResponse {
  message: string;
}

export interface EntriesResponse {
  entries: Entry[];
}
