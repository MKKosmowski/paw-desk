export type UserRole = 'user' | 'admin';

export interface User {
  id: string;
  firstname: string;
  lastname: string;
  login: string;
  email?: string;
  role: UserRole;
  passwordRequest?: boolean;
}

export interface LoginData {
  login: string;
  password: string;
}

export interface RegistrationData extends LoginData {
  firstname: string;
  lastname: string;
}

export interface AdminUserData extends RegistrationData {
  role: UserRole;
}

export interface UsersResponse {
  users: User[];
  pagination: Pagination;
}

export type UserSort = 'login' | 'firstname' | 'lastname' | 'role' | 'createdAt';
export type UserSortOrder = 'asc' | 'desc';

export interface UserQuery {
  page: number;
  limit: number;
  sort: UserSort;
  order: UserSortOrder;
  role?: UserRole;
  search?: string;
  passwordRequest?: boolean;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface UserMutationResponse extends MessageResponse {
  user?: User;
}

export interface AuthResponse {
  message: string;
  user: User;
}

export interface MessageResponse {
  message: string;
}

export interface SessionResponse {
  signedIn: boolean;
  user: User | null;
}
