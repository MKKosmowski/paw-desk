import {Component, inject} from '@angular/core';
import { Router, RouterOutlet, RouterLink } from '@angular/router';
import {User} from './services/user';
import {CommonModule} from '@angular/common';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, CommonModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  userService = inject(User);
  router = inject(Router);

  logout() {
    this.userService.logout(
      () => this.router.navigate(['/']),
      () => undefined,
    );
  }
}
