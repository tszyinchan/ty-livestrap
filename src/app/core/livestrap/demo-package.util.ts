import { ElementType } from './livestrap.constants';
import { LayerDraft } from './livestrap.model';
import { createEmptyLayer } from './livestrap.util';

/** Sample copy written into a first-run demo package, in the active UI language. */
export interface DemoPackageCopy {
  readonly titleName: string;
  readonly titleRole: string;
  readonly subtitleLines: readonly string[];
}

/**
 * Title, Subtitle, and Logo drafts for the first-run demo package.
 * Ordinary new packages still go through `beginNewDraft()`.
 */
export function buildDemoLayers(copy: DemoPackageCopy): LayerDraft[] | null {
  const title = createEmptyLayer(ElementType.Title, 0);
  const subtitle = createEmptyLayer(ElementType.Subtitle, 1);
  const logo = createEmptyLayer(ElementType.Logo, 2);
  if (!title || !subtitle || !logo) return null;

  const settings = title.payload.title;
  const sample = settings?.items[0];
  if (settings && sample) {
    title.payload = {
      ...title.payload,
      title: {
        ...settings,
        items: [{ ...sample, a: copy.titleName, b: copy.titleRole }],
      },
    };
  }

  subtitle.payload = {
    ...subtitle.payload,
    lines: [...copy.subtitleLines],
    index: 0,
    cursor: 0,
  };

  return [title, subtitle, logo];
}
