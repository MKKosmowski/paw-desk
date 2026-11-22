import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error';

export interface ToastMessage {
  id: number;
  text: string;
  type: ToastType;
}

// Po tylu milisekundach toast znika sam.
export const TOAST_DURATION_MS = 5000;

// Najwięcej tylu toastów naraz; nowy toast wypycha najstarszy.
export const MAX_TOASTS = 5;

/** Przechowuje listę powiadomień (toastów) wyświetlanych przez ToastContainerComponent. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;

  readonly toasts = signal<ToastMessage[]>([]);

  success(text: string) {
    this.show(text, 'success');
  }

  error(text: string) {
    this.show(text, 'error');
  }

  remove(id: number) {
    this.toasts.update((toasts) => toasts.filter((toast) => toast.id !== id));
  }

  private show(text: string, type: ToastType) {
    const id = this.nextId++;
    this.toasts.update((toasts) => [...toasts, { id, text, type }].slice(-MAX_TOASTS));
    setTimeout(() => this.remove(id), TOAST_DURATION_MS);
  }
}
