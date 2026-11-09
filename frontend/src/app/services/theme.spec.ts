import { TestBed } from '@angular/core/testing';
import { THEME_STORAGE_KEY, ThemeService } from './theme';

class FakeMediaQuery extends EventTarget {
  constructor(public matches: boolean) {
    super();
  }

  change(matches: boolean): void {
    this.matches = matches;
    const event = new Event('change') as Event & { matches: boolean };
    event.matches = matches;
    this.dispatchEvent(event);
  }
}

function createMemoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key: string) => data.get(key) ?? null,
    key: (index: number) => [...data.keys()][index] ?? null,
    removeItem: (key: string) => void data.delete(key),
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

describe('ThemeService', () => {
  let media: FakeMediaQuery;
  let storage: Storage;

  const createService = (systemDark = false): ThemeService => {
    media = new FakeMediaQuery(systemDark);
    vi.stubGlobal('matchMedia', () => media);
    return TestBed.inject(ThemeService);
  };

  beforeEach(() => {
    storage = createMemoryStorage();
    vi.stubGlobal('localStorage', storage);
    delete document.documentElement.dataset['bsTheme'];
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('defaults to the system mode and follows a light system preference', () => {
    const service = createService(false);

    expect(service.mode()).toBe('system');
    expect(service.resolved()).toBe('light');
    expect(document.documentElement.dataset['bsTheme']).toBe('light');
  });

  it('follows a dark system preference', () => {
    const service = createService(true);

    expect(service.resolved()).toBe('dark');
    expect(document.documentElement.dataset['bsTheme']).toBe('dark');
  });

  it('restores a stored choice over the system preference', () => {
    storage.setItem(THEME_STORAGE_KEY, 'light');
    const service = createService(true);

    expect(service.mode()).toBe('light');
    expect(document.documentElement.dataset['bsTheme']).toBe('light');
  });

  it('ignores an unknown stored value', () => {
    storage.setItem(THEME_STORAGE_KEY, 'purple');

    expect(createService().mode()).toBe('system');
  });

  it('stores the choice and updates the data-bs-theme attribute', () => {
    const service = createService(false);

    service.setMode('dark');

    expect(storage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(document.documentElement.dataset['bsTheme']).toBe('dark');
  });

  it('toggles to the opposite of the shown theme', () => {
    const service = createService(true);

    service.toggle();
    expect(service.mode()).toBe('light');

    service.toggle();
    expect(service.mode()).toBe('dark');
  });

  it('reacts to system preference changes only in the system mode', () => {
    const service = createService(false);

    media.change(true);
    expect(document.documentElement.dataset['bsTheme']).toBe('dark');

    service.setMode('light');
    media.change(false);
    media.change(true);
    expect(document.documentElement.dataset['bsTheme']).toBe('light');
  });

  it('survives unavailable localStorage', () => {
    vi.spyOn(storage, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(storage, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const service = createService(false);

    expect(service.mode()).toBe('system');
    expect(() => service.setMode('dark')).not.toThrow();
    expect(document.documentElement.dataset['bsTheme']).toBe('dark');
  });

  it('works when matchMedia is unavailable', () => {
    vi.stubGlobal('matchMedia', undefined);
    const service = TestBed.inject(ThemeService);

    expect(service.resolved()).toBe('light');
  });
});
