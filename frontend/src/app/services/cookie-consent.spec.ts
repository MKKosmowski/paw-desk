import { TestBed } from '@angular/core/testing';

import { COOKIE_CONSENT_NAME, CookieConsent } from './cookie-consent';

const clearConsentCookie = () => {
  document.cookie = `${COOKIE_CONSENT_NAME}=; Max-Age=0; Path=/`;
};

describe('CookieConsent', () => {
  beforeEach(() => {
    clearConsentCookie();
    TestBed.resetTestingModule();
  });

  afterEach(clearConsentCookie);

  it('is not accepted when the consent cookie is missing', () => {
    expect(TestBed.inject(CookieConsent).accepted()).toBe(false);
  });

  it('is accepted when the consent cookie already exists', () => {
    document.cookie = `${COOKIE_CONSENT_NAME}=accepted; Path=/`;

    expect(TestBed.inject(CookieConsent).accepted()).toBe(true);
  });

  it('ignores a cookie with a different value', () => {
    document.cookie = `${COOKIE_CONSENT_NAME}=other; Path=/`;

    expect(TestBed.inject(CookieConsent).accepted()).toBe(false);
  });

  it('saves the consent cookie on accept', () => {
    const consent = TestBed.inject(CookieConsent);

    consent.accept();

    expect(consent.accepted()).toBe(true);
    expect(document.cookie).toContain(`${COOKIE_CONSENT_NAME}=accepted`);
  });

  it('remembers the consent in a new service instance', () => {
    TestBed.inject(CookieConsent).accept();
    TestBed.resetTestingModule();

    expect(TestBed.inject(CookieConsent).accepted()).toBe(true);
  });
});
