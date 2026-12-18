import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

/**
 * Loads Public-zone global CSS (page chrome, CDK overlay, dialogs).
 * Encapsulation is off so those rules can reach `<html>` and the overlay container.
 */
@Component({
  selector: 'app-public-zone',
  template: '',
  styleUrl: './public-zone.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicZone {}
