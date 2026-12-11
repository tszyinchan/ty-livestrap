import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LayerView } from './layer-view';
import { Stage } from './stage';
import {
  DEFAULT_DURATION_MS,
  PackageLook,
  PreviewBackdrop,
} from './livestrap.constants';
import { LayerDraft } from './livestrap.model';
import { innerDurationMs, layerIsMono, subtitleStyleOf } from './livestrap.util';

@Component({
  selector: 'app-mix-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Stage, LayerView],
  templateUrl: './mix-preview.html',
  styleUrl: './mix-preview.scss',
  host: {
    '[class.wide]': 'wide()',
  },
})
export class MixPreview {
  readonly label = input('');
  readonly layers = input<LayerDraft[]>([]);
  readonly packageLook = input(PackageLook.Color);
  readonly durationMs = input(DEFAULT_DURATION_MS);
  readonly backdrop = input(PreviewBackdrop.Dim);
  /** Layer desk hero — wider than Package's 176px pair. */
  readonly wide = input(false);
  /**
   * Desk preview: show the layer even when Package On/Off is Off,
   * so you can still edit while it's hidden from the mix / OBS.
   */
  readonly forceVisible = input(false);
  /**
   * Desk editing monitor: Color/B&W from Layer Look only.
   * Package Look still greys tiles, Package monitors, and OBS.
   */
  readonly layerLookOnly = input(false);
  /** Desk-only Logo placement outline. */
  readonly outline = input(false);
  readonly layerIsMono = layerIsMono;

  isMono(layer: LayerDraft): boolean {
    if (this.layerLookOnly()) {
      return layerIsMono(layer.look, PackageLook.Color);
    }
    return layerIsMono(layer.look, this.packageLook());
  }

  layoutSnapshot(layer: LayerDraft): LayerDraft['layout'] {
    return { ...layer.layout };
  }

  payloadSnapshot(layer: LayerDraft): LayerDraft['payload'] {
    return {
      ...layer.payload,
      lines: [...layer.payload.lines],
      ...(layer.payload.items
        ? { items: layer.payload.items.map((item) => ({ ...item })) }
        : {}),
      ...(layer.payload.breaking ? { breaking: { ...layer.payload.breaking } } : {}),
      ...(layer.payload.ticker ? { ticker: { ...layer.payload.ticker } } : {}),
      ...(layer.payload.finance
        ? {
            finance: {
              ...layer.payload.finance,
              cycleIds: [...layer.payload.finance.cycleIds],
              ...(layer.payload.finance.boardIds
                ? { boardIds: [...layer.payload.finance.boardIds] }
                : {}),
            },
          }
        : {}),
      style: subtitleStyleOf(layer.payload),
      transition: {
        duration_ms: innerDurationMs(layer.payload),
      },
    };
  }
}
