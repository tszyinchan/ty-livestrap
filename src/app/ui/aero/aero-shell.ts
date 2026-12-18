import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  ViewEncapsulation,
  inject,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ZoneService } from '../../core/zone/zone.service';
import { ToastHost, ToastLook } from '../toast/toast-host';

/**
 * Shell for every screen that uses the Aero look: wallpaper, toasts, and the
 * global Aero tokens. Public pages and the overlay route (/o/:token) are NOT
 * children of this shell, so they never receive any of this CSS.
 *
 * ViewEncapsulation.None on purpose: this component's styles are the global
 * Aero layer (tokens, base font, CDK overlay and backdrop styles).
 */
@Component({
  selector: 'app-aero-shell',
  imports: [RouterOutlet, ToastHost],
  templateUrl: './aero-shell.html',
  styleUrl: './aero-shell.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AeroShell implements OnDestroy {
  private readonly zone = inject(ZoneService);
  protected readonly toastLook = ToastLook;

  constructor() {
    this.zone.enterPanel();
  }

  ngOnDestroy(): void {
    this.zone.leavePanel();
  }
}
