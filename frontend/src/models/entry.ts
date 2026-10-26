export interface Entry {
  title: string;
}

export interface AddEntryResponse {
  message: string;
}

export interface EntriesResponse {
  entries: Entry[];
}
