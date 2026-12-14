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
import { PackageRole } from '../../core/livestrap/livestrap.constants';
import { LivestrapService } from '../../core/livestrap/livestrap.service';
import { layerSummary, packageRoleLabel } from '../../core/livestrap/livestrap.util';
import { Button } from '../../ui/button/button';
import { Icon } from '../../ui/icon/icon';
import { TextInput } from '../../ui/input/input';
import { Spinner } from '../../ui/spinner/spinner';
import { Window } from '../../ui/window/window';
import { PackageNameDialog } from './package-name-dialog';

@Component({
  selector: 'app-panel-list',
  imports: [FormsModule, RouterLink, Button, Icon, TextInput, Spinner, Window],
  templateUrl: './panel-list.html',
  styleUrl: './panel-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelList implements OnInit {
  readonly livestrap = inject(LivestrapService);
  private readonly router = inject(Router);
  private readonly packageNames = inject(PackageNameDialog);

  readonly Source = PackageRole.Source;
  readonly searchQuery = signal('');

  readonly listVm = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const layers = this.livestrap.layers();
    return this.livestrap
      .packages()
      .filter((pkg) => !q || pkg.name.toLowerCase().includes(q))
      .map((pkg) => {
        const packageLayers = layers.filter((layer) => layer.package_id === pkg.id);
        return {
          ...pkg,
          roleLabel: packageRoleLabel(pkg.role),
          layerSummary: layerSummary(packageLayers),
        };
      });
  });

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
