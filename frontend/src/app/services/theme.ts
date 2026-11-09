import { computed, Injectable, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'pawdesk-theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly darkQuery =
    typeof window.matchMedia === 'function' ? window.matchMedia(DARK_QUERY) : null;
  private readonly modeSignal = signal<ThemeMode>(this.readStoredMode());
  private readonly systemDark = signal(this.darkQuery?.matches ?? false);

  readonly mode = this.modeSignal.asReadonly();
  readonly resolved = computed<ResolvedTheme>(() => {
    const mode = this.modeSignal();
    return mode === 'system' ? (this.systemDark() ? 'dark' : 'light') : mode;
  });

  constructor() {
    this.applyTheme(false);
    this.darkQuery?.addEventListener('change', (event) => {
      this.systemDark.set(event.matches);
      this.applyTheme();
    });
  }

  setMode(mode: ThemeMode): void {
    this.modeSignal.set(mode);
    this.storeMode(mode);
    this.applyTheme();
  }

  /** Switches to the opposite of the theme currently shown. */
  toggle(): void {
    this.setMode(this.resolved() === 'dark' ? 'light' : 'dark');
  }

  private applyTheme(animate = true): void {
    const root = document.documentElement;
    const theme = this.resolved();
    if (root.dataset['bsTheme'] === theme) {
      return;
    }

    // Skip color transitions for the instant of the switch, otherwise cards fade between themes.
    if (animate) {
      root.classList.add('theme-switching');
    }
    root.dataset['bsTheme'] = theme;
    if (animate) {
      void root.offsetHeight;
      root.classList.remove('theme-switching');
    }
  }

  private readStoredMode(): ThemeMode {
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      return stored === 'light' || stored === 'dark' ? stored : 'system';
    } catch {
      return 'system';
    }
  }

  private storeMode(mode: ThemeMode): void {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // Storage can be unavailable (private mode); the choice then lasts for this session only.
    }
  }
}
