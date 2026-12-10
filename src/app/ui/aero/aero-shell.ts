import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastHost } from '../toast/toast-host';

/**
 * Shell for every screen that uses the Aero look: wallpaper, toasts, and the
 * global Aero tokens. The overlay route (/o/:token) is NOT a child of this
 * shell, so it never receives any of this CSS.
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
export class AeroShell {}
