import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { filter } from 'rxjs';
import {
  HOME_DESCRIPTION,
  OG_IMAGE_PATH,
  SITE_NAME,
  SITE_ORIGIN,
  canonicalUrl,
  isPrivatePath,
  publicPageFor,
} from './site';

/**
 * Document head for public pages, plus noindex on account, panel, overlay, and local
 * dev routes. English copy is the indexed default; runtime language still
 * updates the tab title and the landing description.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly document = inject(DOCUMENT);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private started = false;
  private canonicalLink: HTMLLinkElement | null = null;
  private jsonLdScript: HTMLScriptElement | null = null;

  start(): void {
    if (this.started) return;
    this.started = true;
    this.apply(this.router.url);
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.apply(event.urlAfterRedirects));
    this.transloco.langChanges$.subscribe(() => this.apply(this.router.url));
  }

  private apply(rawUrl: string): void {
    const path = pathOf(rawUrl);
    if (isPrivatePath(path)) {
      this.applyPrivate(path);
      return;
    }
    const page = publicPageFor(path);
    if (!page) {
      this.applyPrivate(path);
      return;
    }
    const runtimeTitle = this.transloco.translate<string>(page.titleKey);
    const runtimeDescription = page.descriptionKey
      ? this.transloco.translate<string>(page.descriptionKey)
      : page.description;
    this.title.setTitle(runtimeTitle);
    this.meta.updateTag({ name: 'description', content: runtimeDescription });
    this.meta.updateTag({ name: 'robots', content: 'index, follow' });
    this.setCanonical(canonicalUrl(page.path));
    this.setOpenGraph(page.title, page.description, canonicalUrl(page.path));
    this.setJsonLd(page.path === '/');
  }

  private applyPrivate(path: string): void {
    this.meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
    this.setJsonLd(false);
    if (path.startsWith('/o/')) this.title.setTitle('');
  }

  private setCanonical(href: string): void {
    if (!this.canonicalLink) {
      this.canonicalLink = existingCanonical(this.document) ?? this.document.createElement('link');
      this.canonicalLink.rel = 'canonical';
      if (!this.canonicalLink.parentNode) this.document.head.appendChild(this.canonicalLink);
    }
    this.canonicalLink.href = href;
  }

  private setOpenGraph(title: string, description: string, url: string): void {
    const image = `${SITE_ORIGIN}${OG_IMAGE_PATH}`;
    this.meta.updateTag({ property: 'og:site_name', content: SITE_NAME });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:image', content: image });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.updateTag({ name: 'twitter:title', content: title });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    this.meta.updateTag({ name: 'twitter:image', content: image });
  }

  private setJsonLd(onHome: boolean): void {
    if (!onHome) {
      this.jsonLdScript?.remove();
      this.jsonLdScript = null;
      return;
    }
    if (!this.jsonLdScript) {
      this.jsonLdScript = this.document.createElement('script');
      this.jsonLdScript.type = 'application/ld+json';
      this.document.head.appendChild(this.jsonLdScript);
    }
    this.jsonLdScript.textContent = JSON.stringify(homeJsonLd());
  }
}

function existingCanonical(document: Document): HTMLLinkElement | null {
  for (const node of Array.from(document.head.children)) {
    if (node instanceof HTMLLinkElement && node.rel === 'canonical') return node;
  }
  return null;
}

function pathOf(url: string): string {
  const path = url.split('?')[0]?.split('#')[0] ?? '/';
  if (path.length > 1 && path.endsWith('/')) return path.slice(0, -1);
  return path || '/';
}

function homeJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: SITE_NAME,
        url: `${SITE_ORIGIN}/`,
      },
      {
        '@type': 'SoftwareApplication',
        name: SITE_NAME,
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'Web',
        url: `${SITE_ORIGIN}/`,
        description: HOME_DESCRIPTION,
        offers: {
          '@type': 'Offer',
          price: 0,
          priceCurrency: 'USD',
        },
        featureList: [
          'Lower thirds',
          'Subtitles',
          'Clock',
          'Corner bug',
          'Breaking news (Invited)',
          'Ticker (Invited)',
          'Weather (Invited)',
          'Finance (Invited)',
          'OBS Browser Source',
          'Guest trial without an account',
        ],
      },
    ],
  };
}
