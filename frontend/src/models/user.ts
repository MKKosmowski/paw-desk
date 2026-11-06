export type UserRole = 'user' | 'admin';

export interface User {
  id: string;
  firstname: string;
  lastname: string;
  login: string;
  email?: string;
  role: UserRole;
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
