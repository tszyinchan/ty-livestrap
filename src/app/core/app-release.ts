/**
 * Product version. Edit `major`, `minor`, `patch`, and `versionDate` here only.
 * `package.json` and the root of `package-lock.json` must equal
 * `${major}.${minor}.${patch}`. `npm run check:release` checks that,
 * and that `APP_RELEASES[0]` is this same version.
 * `versionDate` is `YYYY-MM-DD`. Nothing here is loaded from Supabase.
 */
export const APP_RELEASE = {
  major: 0,
  minor: 4,
  patch: 10,
  versionDate: '2026-12-21',
} as const;

/** Published notes, newest first. The first entry matches `APP_RELEASE`. */
export const APP_RELEASES: readonly AppReleaseNote[] = [
  {
    major: 0,
    minor: 4,
    patch: 10,
    versionDate: '2026-12-21',
    changes: [
      'Add WebSite structured data and og:site_name metadata for search engines, and include LiveStrap in the landing hero eyebrow.',
    ],
  },
  {
    major: 0,
    minor: 4,
    patch: 9,
    versionDate: '2026-12-21',
    changes: [
      'Remove pill badges, section dividers, and nested card borders across the public pages.',
      'Showcase all eight broadcast layer types on the landing page and replace the three-column plan cards with a two-column access overview.',
    ],
  },
  {
    major: 0,
    minor: 4,
    patch: 8,
    versionDate: '2026-12-21',
    changes: [
      'Replace dark checkerboard backdrops on the landing demo and feature cards with a warm neutral studio gradient.',
    ],
  },
  {
    major: 0,
    minor: 4,
    patch: 7,
    versionDate: '2026-12-21',
    changes: [
      'Redesign the landing page, live demo preview, header, and footer with cleaner contrast and dark OBS preview backdrops.',
      'Replace scroll-reveal and page-enter motion with short transitions on interactive controls, dialogs, and toasts.',
      'Update the Account, Development log, Privacy, and Terms layouts with clearer cards, badges, and section dividers.',
    ],
  },
  {
    major: 0,
    minor: 4,
    patch: 6,
    versionDate: '2026-12-21',
    changes: [
      'Add a short entrance to the landing hero and live demo.',
      'Reveal landing sections and feature graphics the first time they come into view.',
      'Give the account page a short entrance and highlight a newly accepted invite code.',
    ],
  },
  {
    major: 0,
    minor: 4,
    patch: 5,
    versionDate: '2026-12-21',
    changes: [
      'Ask Google and GitHub to show the account picker so a retry can use a different account.',
    ],
  },
  {
    major: 0,
    minor: 4,
    patch: 4,
    versionDate: '2026-12-21',
    changes: [
      'Return Google and GitHub linking to the Account page without a landing-page stop.',
      'Let a guest retry Connect after a failed Google or GitHub return.',
    ],
  },
  {
    major: 0,
    minor: 4,
    patch: 3,
    versionDate: '2026-12-19',
    changes: [
      'Show one Connect Google and Connect GitHub pair on the guest Account page.',
      'Return a guest to Account with a warning when that Google or GitHub account is already linked.',
    ],
  },
  {
    major: 0,
    minor: 4,
    patch: 2,
    versionDate: '2026-12-18',
    changes: [
      'Return guest Google and GitHub linking to the Account page.',
      'Show on that page when the Google or GitHub account is already in use.',
    ],
  },
  {
    major: 0,
    minor: 4,
    patch: 1,
    versionDate: '2026-12-18',
    changes: [
      'Show a message when a guest tries to link a Google or GitHub account that is already in use.',
      'Open the Account page on Sign in to the existing account after that failed link.',
    ],
  },
  {
    major: 0,
    minor: 4,
    patch: 0,
    versionDate: '2026-12-18',
    changes: [
      'Add a signed-in Account page for guest linking, invite codes, sign-out, and giving up a guest.',
      'Move Sign out from the landing header to the Account page.',
      'Let a guest delete that guest account and its packages from the Account page.',
    ],
  },
  {
    major: 0,
    minor: 3,
    patch: 5,
    versionDate: '2026-12-18',
    changes: [
      'Remove invite-code entry and session status from the landing page.',
    ],
  },
  {
    major: 0,
    minor: 3,
    patch: 4,
    versionDate: '2026-12-18',
    changes: ['Remove the guest Link an account block from the landing page.'],
  },
  {
    major: 0,
    minor: 3,
    patch: 3,
    versionDate: '2026-12-18',
    changes: [
      'Update landing hero copy in all four languages and remove redundant hero lines.',
      'Add a narrow-viewport Panel crossing notice with optional acknowledgement and sign-in vs enter Panel actions.',
      'Update Privacy to describe language preference and desktop-layout notice storage in browser storage.',
      'Clear Public and Panel zone classes on the overlay route.',
    ],
  },
  {
    major: 0,
    minor: 3,
    patch: 2,
    versionDate: '2026-12-18',
    changes: [
      'Put Google and GitHub first in the entry dialog, with Continue as guest below.',
      'Rename the landing hero button to Get started.',
      'Update Terms and Privacy for guest sign-in and browser storage.',
    ],
  },
  {
    major: 0,
    minor: 3,
    patch: 1,
    versionDate: '2026-12-18',
    changes: [
      'Keep signed-in visitors on the landing page unless they just signed in.',
      'Show Open Panel without Sign out for a guest session.',
      'Hide email-code sign-in in the entry dialog.',
    ],
  },
  {
    major: 0,
    minor: 3,
    patch: 0,
    versionDate: '2026-12-18',
    changes: [
      'Replace the landing hero actions with Give it a try and an entry dialog.',
      'Open a first-run demo package for a guest or a new sign-in.',
      'Send GitHub and Google sign-in to the panel after return.',
    ],
  },
  {
    major: 0,
    minor: 2,
    patch: 0,
    versionDate: '2026-12-18',
    changes: [
      'Prerender the homepage, terms, privacy, and development log.',
      'Add robots.txt, sitemap.xml, and search metadata for public pages.',
      'Keep the panel and overlay out of search results.',
    ],
  },
  {
    major: 0,
    minor: 1,
    patch: 1,
    versionDate: '2026-12-17',
    changes: ['Remove the subtitle from the releases page.'],
  },
  {
    major: 0,
    minor: 1,
    patch: 0,
    versionDate: '2026-12-10',
    changes: ['Initial version.'],
  },
];

export interface AppReleaseNote {
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
  readonly versionDate: string;
  readonly changes: readonly string[];
}

/** Display form of a release triple. The numbers stay in `APP_RELEASE`. */
export function releaseVersion(release: Pick<AppReleaseNote, 'major' | 'minor' | 'patch'>): string {
  return `${release.major}.${release.minor}.${release.patch}`;
}
