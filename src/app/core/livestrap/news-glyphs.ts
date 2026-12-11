import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { newsVerticalGlyphs } from './news-layout';

/** One vertical cell per laid-out mark. Used by Breaking and upright Ticker. */
@Component({
  selector: 'app-news-glyphs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './news-glyphs.html',
  styleUrl: './news-glyphs.scss',
})
export class NewsGlyphs {
  readonly text = input.required<string>();
  readonly glyphs = computed(() => newsVerticalGlyphs(this.text()));
}
