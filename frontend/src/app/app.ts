import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterOutlet, RouterLink, NavigationEnd } from '@angular/router';
import { User } from './services/user';
import { CommonModule, Location } from '@angular/common';
import { filter, map } from 'rxjs';
import { CookieConsent } from './services/cookie-consent';
import { ThemeService } from './services/theme';
import { CookieConsentModalComponent } from './components/cookie-consent-modal/cookie-consent-modal';
import { ToastContainerComponent } from './components/toast-container/toast-container';

const PRIVACY_POLICY_PATH = '/polityka-prywatnosci';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    RouterLink,
    CommonModule,
    CookieConsentModalComponent,
    ToastContainerComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  userService = inject(User);
  router = inject(Router);
  cookieConsent = inject(CookieConsent);
  themeService = inject(ThemeService);
  isMenuOpen = false;
  readonly currentYear = new Date().getFullYear();

  private readonly currentPath = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects.split(/[?#]/)[0]),
    ),
    { initialValue: inject(Location).path().split(/[?#]/)[0] },
  );

  // Na stronie polityki prywatności modal nie zasłania treści, którą użytkownik chce przeczytać.
  readonly showCookieModal = computed(
    () => !this.cookieConsent.accepted() && this.currentPath() !== PRIVACY_POLICY_PATH,
  );

  toggleMenu() {
    this.isMenuOpen = !this.isMenuOpen;
  }

  closeMenu() {
    this.isMenuOpen = false;
  }

  logout() {
    this.userService.logout(
      () => this.router.navigate(['/login']),
      () => undefined,
    );
  }
}
