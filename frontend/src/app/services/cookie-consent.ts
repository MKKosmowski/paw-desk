import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';

export const COOKIE_CONSENT_NAME = 'cookie_consent';
const COOKIE_CONSENT_VALUE = 'accepted';
const COOKIE_CONSENT_MAX_AGE_SECONDS = 365 * 24 * 60 * 60;

/** Zapamiętuje w pliku cookie, że użytkownik zapoznał się z informacją o cookies. */
@Injectable({ providedIn: 'root' })
export class CookieConsent {
  private readonly document = inject(DOCUMENT);
  private readonly acceptedState = signal(this.hasConsentCookie());

  readonly accepted = this.acceptedState.asReadonly();

  accept(): void {
    const secure = this.document.location?.protocol === 'https:' ? '; Secure' : '';
    this.document.cookie =
      `${COOKIE_CONSENT_NAME}=${COOKIE_CONSENT_VALUE}` +
      `; Max-Age=${COOKIE_CONSENT_MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secure}`;
    this.acceptedState.set(true);
  }

  private hasConsentCookie(): boolean {
    return this.document.cookie
      .split(';')
      .some((cookie) => cookie.trim() === `${COOKIE_CONSENT_NAME}=${COOKIE_CONSENT_VALUE}`);
  }
}
