import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NotificationService } from '../../core/notification/notification.service';
import { Button } from '../../ui/button/button';
import { ConfirmService } from '../../ui/confirm-dialog/confirm.service';
import { Icon } from '../../ui/icon/icon';
import { TextInput } from '../../ui/input/input';
import { Segmented } from '../../ui/segmented/segmented';
import { Spinner } from '../../ui/spinner/spinner';
import { Switch } from '../../ui/switch/switch';
import { SegmentedOption } from '../../ui/ui.model';
import { Window } from '../../ui/window/window';

enum PlayMode {
  Direct = 'direct',
  Studio = 'studio',
}

enum LookMode {
  Color = 'color',
  Mono = 'mono',
}

/** Number of glass tiles in the blur stress test. */
const STRESS_COUNTS = [0, 8, 16, 32] as const;

/**
 * Dev-only page that shows every Aero primitive in one place, so the look can
 * be judged and blur performance can be tested before real screens use it.
 */
@Component({
  selector: 'app-kitchen-sink',
  imports: [FormsModule, RouterLink, Button, Icon, TextInput, Segmented, Spinner, Switch, Window],
  templateUrl: './kitchen-sink.html',
  styleUrl: './kitchen-sink.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KitchenSink {
  private readonly notifications = inject(NotificationService);
  private readonly confirmService = inject(ConfirmService);

  protected readonly playModeOptions: readonly SegmentedOption<PlayMode>[] = [
    { value: PlayMode.Direct, label: 'Direct' },
    { value: PlayMode.Studio, label: 'Studio mode' },
  ];
  protected readonly lookOptions: readonly SegmentedOption<LookMode>[] = [
    { value: LookMode.Color, label: 'Color' },
    { value: LookMode.Mono, label: 'B&W' },
  ];
  protected readonly stressOptions: readonly SegmentedOption<number>[] = STRESS_COUNTS.map(
    (count) => ({ value: count, label: count === 0 ? 'Off' : String(count) }),
  );

  protected readonly playMode = signal(PlayMode.Direct);
  protected readonly look = signal(LookMode.Color);
  protected readonly switchOn = signal(true);
  protected readonly animateBackdrop = signal(false);
  protected readonly stressCount = signal<number>(STRESS_COUNTS[0]);
  protected readonly stressTiles = computed(() =>
    Array.from({ length: this.stressCount() }, (_, index) => index),
  );

  protected text = 'Lower third headline';
  protected readonly busy = signal(false);
  protected readonly confirmResult = signal('');

  protected showSuccess(): void {
    this.notifications.showSuccess('Package saved.');
  }

  protected showInfo(): void {
    this.notifications.showInfo('Studio mode is on. Changes wait for Take.');
  }

  protected showError(): void {
    this.notifications.handleError(
      'Could not save the package',
      new Error('Network request failed'),
    );
  }

  protected async runBusy(): Promise<void> {
    this.busy.set(true);
    await new Promise<void>((resolve) => setTimeout(resolve, 1500));
    this.busy.set(false);
    this.notifications.showSuccess('Done.');
  }

  protected async openConfirm(destructive: boolean): Promise<void> {
    const confirmed = await this.confirmService.confirm({
      title: destructive ? 'Delete package' : 'Take to air',
      message: destructive
        ? 'This package and its layers will be removed. OBS URLs stop working.'
        : 'Send the pending changes to the On air output?',
      confirmLabel: destructive ? 'Delete' : 'Take',
      destructive,
    });
    this.confirmResult.set(confirmed ? 'Confirmed' : 'Cancelled');
  }
}
