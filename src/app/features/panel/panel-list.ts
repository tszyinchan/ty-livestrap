import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { formatNumber } from '../../core/i18n/format';
import { elementLabelKey } from '../../core/i18n/panel-labels';
import { PackageRole } from '../../core/livestrap/livestrap.constants';
import { LivestrapService } from '../../core/livestrap/livestrap.service';
import { Button } from '../../ui/button/button';
import { Icon } from '../../ui/icon/icon';
import { TextInput } from '../../ui/input/input';
import { LanguageSwitcher } from '../../ui/language-switcher/language-switcher';
import { Spinner } from '../../ui/spinner/spinner';
import { Window } from '../../ui/window/window';
import { PackageNameDialog } from './package-name-dialog';

@Component({
  selector: 'app-panel-list',
  imports: [
    FormsModule,
    RouterLink,
    TranslocoDirective,
    Button,
    Icon,
    TextInput,
    LanguageSwitcher,
    Spinner,
    Window,
  ],
  templateUrl: './panel-list.html',
  styleUrl: './panel-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelList implements OnInit {
  readonly livestrap = inject(LivestrapService);
  private readonly router = inject(Router);
  private readonly packageNames = inject(PackageNameDialog);
  private readonly transloco = inject(TranslocoService);

  readonly Source = PackageRole.Source;
  readonly searchQuery = signal('');

  readonly listVm = computed(() => {
    this.transloco.activeLang();
    const q = this.searchQuery().toLowerCase().trim();
    const layers = this.livestrap.layers();
    return this.livestrap
      .packages()
      .filter((pkg) => !q || pkg.name.toLowerCase().includes(q))
      .map((pkg) => {
        const packageLayers = layers.filter((layer) => layer.package_id === pkg.id);
        const summary =
          packageLayers.length === 0
            ? this.transloco.translate('panel.list.noLayers')
            : packageLayers
                .map((layer) => this.transloco.translate(elementLabelKey(layer.element_type)))
                .join(' · ');
        return {
          ...pkg,
          roleLabel: this.transloco.translate(
            pkg.role === PackageRole.Source ? 'panel.edit.source' : 'panel.edit.channel',
          ),
          layerSummary: summary,
        };
      });
  });

  protected totalLabel(count: number): string {
    return this.transloco.translate('panel.list.total', {
      count: formatNumber(count, this.transloco.getActiveLang()),
    });
  }

  ngOnInit(): void {
    void this.livestrap.fetchAllPackages();
    this.livestrap.clearDraft();
  }

  refresh(): void {
    void this.livestrap.fetchAllPackages(true);
  }

  async newPackage(): Promise<void> {
    const name = await this.packageNames.ask();
    if (!name) return;
    this.livestrap.clearDraft();
    this.livestrap.beginNewDraft();
    const item = this.livestrap.draftItem();
    if (!item) return;
    item.name = name;
    const saved = await this.livestrap.savePackage(item, this.livestrap.draftLayers());
    if (!saved) return;
    // The in-memory draft was marked clean before the name was filled in, so
    // the Panel would treat that saved package as unsaved. Drop it and let
    // the Panel load the row it just wrote.
    this.livestrap.clearDraft();
    await this.router.navigate(['/panel', saved.packageId]);
  }
}
