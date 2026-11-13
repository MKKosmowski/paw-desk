export type EntryCategory = string;
export type EntryStatus = 'open' | 'in_progress' | 'closed';
export type EntrySort = 'createdAt' | 'title' | 'status' | 'category';
export type EntrySortOrder = 'asc' | 'desc';

export interface EntryQuery {
  page: number;
  limit: number;
  sort: EntrySort;
  order: EntrySortOrder;
  category?: string;
  status?: EntryStatus;
  scope: 'all' | 'mine';
}

export interface Entry {
  _id: string;
  userId: string;
  title: string;
  description: string;
  category: EntryCategory;
  status: EntryStatus;
  createdAt: string;
  updatedAt?: string;
  image?: EntryImage;
}

export interface EntryImage {
  fileName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

export interface EntryFormData {
  title: string;
  description: string;
  category: EntryCategory | '';
  status: EntryStatus;
  imageFile: File | null;
  removeImage: boolean;
}

export type FormErrorField = 'title' | 'description' | 'category' | 'message';
export type FormErrors = Partial<Record<FormErrorField, string>>;

export interface AddEntryResponse {
  message: string;
  id: string;
}

export interface EntryMutationResponse {
  message: string;
}

export interface EntriesResponse {
  entries: Entry[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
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
