import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { WheelSelect, WheelStep } from '../../core/livestrap/wheel.directive';
import {
  SUBTITLE_FONT_GROUPS,
  SUBTITLE_FONT_OPTIONS,
  TEXT_GRADIENT_ANGLE,
  TEXT_GRADIENT_TO,
  TEXT_WEIGHT_BOLD,
  TEXT_WEIGHT_REGULAR,
  SubtitleFontGroup,
  SubtitleFontOption,
} from '../../core/livestrap/livestrap.constants';
import { SubtitleStyle } from '../../core/livestrap/livestrap.model';
import {
  fontPxToStoredVh,
  fontVhToDisplayPx,
} from '../../core/livestrap/title-units.util';

import { Button } from '../../ui/button/button';
import { Segmented } from '../../ui/segmented/segmented';

@Component({
  selector: 'app-text-style-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, TranslocoDirective, Button, Segmented, WheelSelect, WheelStep],
  templateUrl: './text-style-editor.html',
  styleUrl: './text-style-editor.scss',
})
export class TextStyleEditor {
  private readonly transloco = inject(TranslocoService);
  readonly paint = input.required<SubtitleStyle>();
  readonly changed = output<void>();
  /** Size is shown in Stage pixels (stored value stays vh). `vh` is kept only as an opt-in. */
  readonly sizeUnit = input<'vh' | 'px'>('px');
  /** Effective values behind absent fields (Subtitle News / Show presets). */
  readonly defaults = input<Partial<SubtitleStyle> | null>(null);
  readonly sizePxMin = fontVhToDisplayPx(1);
  readonly sizePxMax = fontVhToDisplayPx(20);

  readonly fontGroups = SUBTITLE_FONT_GROUPS;

  groupLabel(id: SubtitleFontGroup): string {
    return this.transloco.translate(
      id === 'web' ? 'panel.style.webFonts' : 'panel.style.installed',
    );
  }

  fontLabel(font: SubtitleFontOption): string {
    return font.label === 'Round gothic'
      ? this.transloco.translate('panel.style.roundGothic')
      : font.label;
  }

  fillOptions() {
    return [
      { value: 'solid', label: this.transloco.translate('panel.style.solid') },
      { value: 'gradient', label: this.transloco.translate('panel.style.gradient') },
    ];
  }
  readonly fontOptions = SUBTITLE_FONT_OPTIONS;
  readonly textGradientTo = TEXT_GRADIENT_TO;
  readonly textGradientAngle = TEXT_GRADIENT_ANGLE;
  readonly customFontOpen = signal(false);
  readonly fontWheelValues: readonly string[] = [
    '',
    ...SUBTITLE_FONT_GROUPS.flatMap((group) =>
      SUBTITLE_FONT_OPTIONS.filter((font) => font.group === group.id).map(
        (font) => font.value,
      ),
    ) as string[],
  ];

  fontsInGroup(group: SubtitleFontGroup) {
    return this.fontOptions.filter((font) => font.group === group);
  }

  selectedFontValue(): string {
    if (this.customFontOpen()) return '__custom__';
    const family = this.paint().fontFamily?.trim();
    if (!family) return '';
    const match = this.fontOptions.find((opt) => opt.value === family);
    return match ? match.value : '__custom__';
  }

  isCustomFont(): boolean {
    return this.selectedFontValue() === '__custom__';
  }

  onFontSelect(value: string): void {
    if (value === '__custom__') {
      this.customFontOpen.set(true);
      this.changed.emit();
      return;
    }
    this.customFontOpen.set(false);
    this.paint().fontFamily = value || undefined;
    this.changed.emit();
  }

  toggles(): string[] {
    const style = this.paint();
    const values: string[] = [];
    if (style.fontWeight === TEXT_WEIGHT_BOLD) values.push('bold');
    if (style.italic) values.push('italic');
    if (style.underline) values.push('underline');
    if (style.strike) values.push('strike');
    return values;
  }

  togglePaint(flag: 'bold' | 'italic' | 'underline' | 'strike'): void {
    const style = this.paint();
    if (flag === 'bold') {
      style.fontWeight =
        style.fontWeight === TEXT_WEIGHT_BOLD ? TEXT_WEIGHT_REGULAR : TEXT_WEIGHT_BOLD;
    } else if (flag === 'italic') style.italic = !style.italic;
    else if (flag === 'underline') style.underline = !style.underline;
    else style.strike = !style.strike;
    this.changed.emit();
  }

  gradientOn(): boolean {
    return this.paint().gradientTo !== undefined;
  }

  onFill(picked: string): void {
    const style = this.paint();
    if (picked === 'gradient') {
      style.gradientTo = style.gradientTo || TEXT_GRADIENT_TO;
      style.gradientAngle = style.gradientAngle ?? TEXT_GRADIENT_ANGLE;
    } else {
      style.gradientTo = undefined;
      style.gradientAngle = undefined;
    }
    this.changed.emit();
  }

  /** Stored value, else the preset default, else the editor fallback. */
  val<K extends keyof SubtitleStyle>(
    key: K,
    fallback: NonNullable<SubtitleStyle[K]>,
  ): NonNullable<SubtitleStyle[K]> {
    return (this.paint()[key] ??
      this.defaults()?.[key] ??
      fallback) as NonNullable<SubtitleStyle[K]>;
  }

  sizePx(): number {
    return fontVhToDisplayPx(this.val('fontSize', 3.5));
  }

  setSizePx(value: number | null): void {
    if (value === null || !Number.isFinite(value)) return;
    this.paint().fontSize = fontPxToStoredVh(value);
    this.changed.emit();
  }

  onGradientTo(value: string): void {
    this.paint().gradientTo = value.trim() || TEXT_GRADIENT_TO;
    this.changed.emit();
  }

  touch(): void {
    this.changed.emit();
  }
}
