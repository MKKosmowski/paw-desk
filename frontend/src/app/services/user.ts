import {inject, Injectable, signal} from '@angular/core';
import {HttpClient} from '@angular/common/http';

@Injectable({
  providedIn: 'root',
})
export class User {
  loggedIn = signal<boolean>(false);
  firstName = "";
  lastName = "";
  user: User | null = null;

  httpClient = inject(HttpClient);

  public login(firstname: string, lastname: string) {
    this.loggedIn = signal<boolean>(true);
    this.firstName = firstname
    this.lastName = lastname
  }

  public logout(): void {
    this.firstName = "";
    this.lastName = "";
    this.loggedIn.set(false);
  }
}
