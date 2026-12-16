import { Injectable, inject, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { Toast, ToastKind } from './notification.model';

/** How long a toast stays on screen. Errors stay longer so they can be read. */
const TOAST_MS: Record<ToastKind, number> = {
  [ToastKind.Success]: 4000,
  [ToastKind.Info]: 4000,
  [ToastKind.Error]: 8000,
};

/** Best-effort readable text from anything that can be thrown. */
function describeError(error: unknown): string {
  if (typeof error === 'string') {
    return error;
  }
  if (typeof error === 'object' && error !== null && 'message' in error) {
    if (typeof error.message === 'string' && error.message.length > 0) {
      return error.message;
    }
  }
  return '';
}

/**
 * User feedback for every async action. Services call `showSuccess` and
 * `handleError`; nothing fails silently.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly transloco = inject(TranslocoService);
  private nextId = 1;
  private readonly toastList = signal<readonly Toast[]>([]);

  readonly toasts = this.toastList.asReadonly();

  showSuccess(message: string): void {
    this.push(ToastKind.Success, message);
  }

  showInfo(message: string): void {
    this.push(ToastKind.Info, message);
  }

  /** Shows "<context>: <reason>". `context` says what the user was doing. */
  handleError(context: string, error: unknown): void {
    const reason = describeError(error) || this.transloco.translate('common.unknownError');
    this.push(ToastKind.Error, `${context}: ${reason}`);
  }

  dismiss(id: number): void {
    this.toastList.update((list) => list.filter((toast) => toast.id !== id));
  }

  private push(kind: ToastKind, message: string): void {
    const id = this.nextId++;
    this.toastList.update((list) => [...list, { id, kind, message }]);
    setTimeout(() => this.dismiss(id), TOAST_MS[kind]);
  }
}
