import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { CookieConsentModalComponent } from './cookie-consent-modal';

describe('CookieConsentModalComponent', () => {
  let component: CookieConsentModalComponent;
  let fixture: ComponentFixture<CookieConsentModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CookieConsentModalComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(CookieConsentModalComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('informs the user that using the site means accepting cookies', () => {
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('akceptujesz');
    expect(text).toContain('cookies');
  });

  it('links to the privacy policy', () => {
    expect(fixture.nativeElement.querySelector('a[href="/polityka-prywatnosci"]')).toBeTruthy();
  });

  it('emits accept when the button is clicked', () => {
    const accept = vi.fn();
    component.accept.subscribe(accept);

    fixture.nativeElement.querySelector('button').click();

    expect(accept).toHaveBeenCalledTimes(1);
  });

  it('is exposed as a modal dialog', () => {
    const dialog = fixture.nativeElement.querySelector('[role="dialog"]');

    expect(dialog.getAttribute('aria-modal')).toBe('true');
  });
});
