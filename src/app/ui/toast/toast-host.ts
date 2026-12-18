import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NotificationService } from '../../core/notification/notification.service';
import { ToastKind } from '../../core/notification/notification.model';
import { Button } from '../button/button';
import { Icon } from '../icon/icon';
import { IconName } from '../ui.model';

const TOAST_ICON: Record<ToastKind, IconName> = {
  [ToastKind.Success]: 'check-circle',
  [ToastKind.Error]: 'alert',
  [ToastKind.Info]: 'info',
};

/** Aero toasts in the Panel. Plain toasts on Public pages. */
export const ToastLook = {
  Aero: 'aero',
  Public: 'public',
} as const;

export type ToastLook = (typeof ToastLook)[keyof typeof ToastLook];

/** Renders the toasts of NotificationService. Each zone shell places one host. */
@Component({
  selector: 'app-toast-host',
  imports: [Button, Icon, TranslocoPipe],
  templateUrl: './toast-host.html',
  styleUrl: './toast-host.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastHost {
  protected readonly notifications = inject(NotificationService);
  protected readonly ToastKind = ToastKind;
  protected readonly looks = ToastLook;

  readonly look = input<ToastLook>(ToastLook.Aero);

  protected iconFor(kind: ToastKind): IconName {
    return TOAST_ICON[kind];
  }
}
