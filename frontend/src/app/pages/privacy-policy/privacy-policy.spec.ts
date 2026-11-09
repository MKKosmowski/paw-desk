import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { PrivacyPolicy } from './privacy-policy';

describe('PrivacyPolicy', () => {
  let fixture: ComponentFixture<PrivacyPolicy>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PrivacyPolicy],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(PrivacyPolicy);
    await fixture.whenStable();
  });

  it('renders the page heading', () => {
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain(
      'Polityka prywatności',
    );
  });

  it('describes the cookies used by the site', () => {
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('cookie_consent');
    expect(text).toContain('akceptujesz używanie plików cookies');
  });

  it('shows the contact address as a mailto link', () => {
    const link = fixture.nativeElement.querySelector('a[href^="mailto:"]');

    expect(link?.getAttribute('href')).toBe('mailto:prywatnosc@pawdesk.example');
  });

  it('links back to the home page', () => {
    expect(fixture.nativeElement.querySelector('.policy__back')?.getAttribute('href')).toBe('/');
  });
});
