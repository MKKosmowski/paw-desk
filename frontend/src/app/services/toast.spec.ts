import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { TOAST_DURATION_MS, ToastService } from './toast';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    vi.useFakeTimers();
    service = TestBed.inject(ToastService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('adds success and error toasts', () => {
    service.success('Zapisano');
    service.error('Błąd');

    expect(service.toasts().map((toast) => [toast.type, toast.text])).toEqual([
      ['success', 'Zapisano'],
      ['error', 'Błąd'],
    ]);
  });

  it('removes a toast by id', () => {
    service.success('Pierwszy');
    service.success('Drugi');

    service.remove(service.toasts()[0].id);

    expect(service.toasts().map((toast) => toast.text)).toEqual(['Drugi']);
  });

  it('removes a toast automatically after the timeout', () => {
    service.success('Zniknie');

    vi.advanceTimersByTime(TOAST_DURATION_MS);

    expect(service.toasts()).toEqual([]);
  });
});
