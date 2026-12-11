import { NgStyle } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DEFAULT_CLOCK_LAYOUT } from './livestrap.constants';
import { Layout, SubtitleStyle } from './livestrap.model';
import { defaultBugStyle, subtitleTextParts, textBoxLayoutToCss } from './livestrap.util';

@Component({
  selector: 'app-text-box',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgStyle],
  templateUrl: './text-box.html',
  styleUrl: './text-box.scss',
})
export class TextBox {
  readonly text = input('');
  readonly layout = input<Layout>({ ...DEFAULT_CLOCK_LAYOUT });
  readonly style = input<SubtitleStyle>(defaultBugStyle());

  /** Method, not computed: the desk mutates `style` in place. */
  rowCss(): Record<string, string> {
    return textBoxLayoutToCss(this.layout(), this.style());
  }

  gradientOn(): boolean {
    return this.style().gradientTo !== undefined;
  }
  readonly parts = computed(() => subtitleTextParts(this.text()));
}
