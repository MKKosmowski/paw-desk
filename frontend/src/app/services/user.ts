import {Injectable, signal} from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class User {
  loggedIn = signal<boolean>(false);
  firstName = "";
  lastName = "";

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
