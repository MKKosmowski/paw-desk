import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { User } from './services/user';
import { COOKIE_CONSENT_NAME } from './services/cookie-consent';

const clearConsentCookie = () => {
  document.cookie = `${COOKIE_CONSENT_NAME}=; Max-Age=0; Path=/`;
};

describe('App', () => {
  beforeEach(async () => {
    clearConsentCookie();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        {
          provide: User,
          useValue: {
            currentUser: signal({
              id: '1',
              firstname: 'Ada',
              lastname: 'Admin',
              login: 'admin',
              role: 'admin',
            }),
            loggedIn: signal(true),
          },
        },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.app-brand')?.textContent).toContain('pawdesk');
  });

  it('links an administrator to the administration menu from panel navigation', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('a[href="/dashboard?adminView=menu"]')).toBeTruthy();
  });

  it('links the privacy policy in the footer', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    expect(
      fixture.nativeElement.querySelector('footer a[href="/polityka-prywatnosci"]'),
    ).toBeTruthy();
  });

  it('shows the cookie modal until the consent is accepted and remembers it', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-cookie-consent-modal')).toBeTruthy();

    fixture.nativeElement.querySelector('app-cookie-consent-modal button').click();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('app-cookie-consent-modal')).toBeNull();
    expect(document.cookie).toContain(`${COOKIE_CONSENT_NAME}=accepted`);
  });

  it('does not show the cookie modal when the consent cookie already exists', async () => {
    document.cookie = `${COOKIE_CONSENT_NAME}=accepted; Path=/`;
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('app-cookie-consent-modal')).toBeNull();
  });

  it('toggles the theme with the navigation button', async () => {
    delete document.documentElement.dataset['bsTheme'];
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('.app-nav__theme');

    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(document.documentElement.dataset['bsTheme']).toBe('light');

    button.click();
    await fixture.whenStable();
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.dataset['bsTheme']).toBe('dark');

    button.click();
    await fixture.whenStable();
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(document.documentElement.dataset['bsTheme']).toBe('light');
  });
});
