/** Production origin used in canonical, Open Graph, sitemap, and JSON-LD URLs. */
export const SITE_ORIGIN = 'https://livestrap.tychan.net';

export const SITE_NAME = 'LiveStrap';

export const OG_IMAGE_PATH = '/og-image.png';

export const HOME_TITLE = 'LiveStrap - Free OBS Broadcast Graphics in Your Browser';

export const HOME_DESCRIPTION =
  'Free web CG panel for OBS. Control lower thirds, subtitles and logo from one panel, then add it to OBS as a Browser Source. No install. Try as a guest without an account. Ticker and more with an invite.';

/** Indexable public paths. Keep in sync with sitemap.xml. */
export const PUBLIC_PATHS = ['/', '/terms', '/privacy', '/development-log'] as const;

export type PublicPath = (typeof PUBLIC_PATHS)[number];

export interface PublicPageSeo {
  readonly path: PublicPath;
  readonly title: string;
  readonly description: string;
  readonly titleKey: string;
  readonly descriptionKey: string | null;
}

export const PUBLIC_PAGES: readonly PublicPageSeo[] = [
  {
    path: '/',
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    titleKey: 'landing.meta.title',
    descriptionKey: 'landing.meta.description',
  },
  {
    path: '/terms',
    title: 'Terms - LiveStrap',
    description: 'Terms of use for LiveStrap, the free web CG panel for OBS.',
    titleKey: 'legal.termsTitle',
    descriptionKey: null,
  },
  {
    path: '/privacy',
    title: 'Privacy - LiveStrap',
    description:
      'Privacy information for LiveStrap, including accounts, packages, logo files, and overlay links.',
    titleKey: 'legal.privacyTitle',
    descriptionKey: null,
  },
  {
    path: '/development-log',
    title: 'Development log - LiveStrap',
    description: 'Public development log of LiveStrap version notes.',
    titleKey: 'developmentLog.metaTitle',
    descriptionKey: null,
  },
];

export function canonicalUrl(path: string): string {
  if (path === '/' || path === '') return `${SITE_ORIGIN}/`;
  return `${SITE_ORIGIN}${path}`;
}

export function isPrivatePath(path: string): boolean {
  return (
    path === '/account' ||
    path === '/panel' ||
    path.startsWith('/panel/') ||
    path.startsWith('/o/') ||
    path === '/dev/kitchen-sink' ||
    path.startsWith('/dev/')
  );
}

export function publicPageFor(path: string): PublicPageSeo | null {
  const normalized = path === '' ? '/' : path;
  return PUBLIC_PAGES.find((page) => page.path === normalized) ?? null;
}
