import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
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

/** Renders the toasts of NotificationService. Placed once in AeroShell. */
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

  protected iconFor(kind: ToastKind): IconName {
    return TOAST_ICON[kind];
  }
}
