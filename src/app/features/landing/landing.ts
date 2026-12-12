import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { RedeemStatus } from '../../core/auth/auth.model';
import { Button } from '../../ui/button/button';
import { TextInput } from '../../ui/input/input';
import { Spinner } from '../../ui/spinner/spinner';
import { Window } from '../../ui/window/window';
import { SignInOptions } from './sign-in-options';

/**
 * Entry page. Visitors start as a guest, or register with GitHub, Google or
 * an email code. Registered users unlock every element with an invite code.
 */
@Component({
  selector: 'app-landing',
  imports: [FormsModule, RouterLink, Button, TextInput, Spinner, Window, SignInOptions],
  templateUrl: './landing.html',
  styleUrl: './landing.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Landing {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly inviteCode = signal('');

  protected async startAsGuest(): Promise<void> {
    if (await this.auth.continueAsGuest()) {
      await this.router.navigateByUrl('/panel');
    }
  }

  protected async redeem(): Promise<void> {
    const code = this.inviteCode().trim();
    if (!code) return;
    const result = await this.auth.redeemInviteCode(code);
    if (
      result?.status === RedeemStatus.Redeemed ||
      result?.status === RedeemStatus.AlreadyHasAccess
    ) {
      this.inviteCode.set('');
    }
  }

  protected async signOut(): Promise<void> {
    await this.auth.signOut();
  }
}
