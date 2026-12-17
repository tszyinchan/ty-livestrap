import { Injectable, inject, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { guestLimitMessage } from '../i18n/guest-limit';
import { Toast, ToastKind } from './notification.model';

/** Developer sentences raised in the app. They stay off the headline. */
const INTERNAL_ERRORS = new Set([
  'Not signed in',
  'package row was incomplete',
  'Saved package row was incomplete',
  'Inserted layer row was incomplete',
  'Copied layer row was incomplete',
]);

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

  /**
   * `context` is the translated headline. A database or network error stays
   * on a second line. A guest-limit error replaces the headline with the
   * translated limit and keeps the database text on that second line.
   * One argument is a sentence we wrote, already translated.
   */
  handleError(context: string, error?: unknown): void {
    if (error === undefined) {
      this.push(ToastKind.Error, context);
      return;
    }
    const raw = describeError(error);
    const guest = guestLimitMessage(raw, this.transloco.getActiveLang(), (key, params) =>
      this.transloco.translate(key, params),
    );
    if (guest) {
      this.push(ToastKind.Error, guest, raw);
      return;
    }
    if (typeof error === 'string') {
      this.push(ToastKind.Error, error);
      return;
    }
    if (isTechnical(error, raw)) {
      const detail = raw || this.transloco.translate('common.unknownError');
      this.push(ToastKind.Error, context, detail);
      return;
    }
    const reason = raw || this.transloco.translate('common.unknownError');
    this.push(ToastKind.Error, `${context}: ${reason}`);
  }

  dismiss(id: number): void {
    this.toastList.update((list) => list.filter((toast) => toast.id !== id));
  }

  private push(kind: ToastKind, message: string, detail?: string): void {
    const id = this.nextId++;
    const toast: Toast = detail ? { id, kind, message, detail } : { id, kind, message };
    this.toastList.update((list) => [...list, toast]);
    setTimeout(() => this.dismiss(id), TOAST_MS[kind]);
  }
}

function isTechnical(error: unknown, raw: string): boolean {
  if (INTERNAL_ERRORS.has(raw)) return true;
  if (error instanceof TypeError) return true;
  if (typeof error === 'object' && error !== null && 'code' in error) return true;
  if (error instanceof Error) return false;
  return typeof error === 'object' && error !== null;
}
