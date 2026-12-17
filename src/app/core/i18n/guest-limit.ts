import { formatNumber } from './format';
import { elementTypeKey } from './panel-labels';

type Translate = (key: string, params?: Readonly<Record<string, string | number>>) => string;

/**
 * Turns a `LIVESTRAP_GUEST_LIMIT:` database error into the Panel sentence.
 * Returns null when the text is some other failure. The caller keeps the raw
 * text as the secondary line.
 */
export function guestLimitMessage(raw: string, lang: string, translate: Translate): string | null {
  const marker = 'LIVESTRAP_GUEST_LIMIT:';
  const at = raw.indexOf(marker);
  if (at < 0) return null;
  const body = raw.slice(at + marker.length);
  const countOf = (digits: string) => formatNumber(Number(digits), lang);

  const packages = body.match(/at most (\d+) package/);
  if (packages?.[1]) {
    return translate('panel.errors.guestPackages', { count: countOf(packages[1]) });
  }
  const layers = body.match(/at most (\d+) layers/);
  if (layers?.[1]) {
    return translate('panel.errors.guestLayers', { count: countOf(layers[1]) });
  }
  const lines = body.match(/at most (\d+) text lines/);
  if (lines?.[1]) {
    return translate('panel.errors.guestLines', { count: countOf(lines[1]) });
  }
  const element = body.match(/element type "([^"]+)"/);
  if (element?.[1]) {
    const key = elementTypeKey(element[1]);
    return translate('panel.errors.guestElement', {
      type: key ? translate(key) : element[1],
    });
  }
  if (body.includes('built-in images')) {
    return translate('panel.errors.guestImages');
  }
  return null;
}
