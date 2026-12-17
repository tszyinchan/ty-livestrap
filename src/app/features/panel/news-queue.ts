import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { formatNumber } from '../../core/i18n/format';
import { BREAKING_WARN_CHARS } from '../../core/livestrap/livestrap.constants';
import { NewsInsertAt, NewsItem } from '../../core/livestrap/livestrap.model';
import {
  breakingTextIsTight,
  createNewsItem,
  editNewsItem,
  insertNewsItems,
  newsCharCount,
  parseNewsLines,
} from '../../core/livestrap/livestrap.util';
import { NotificationService } from '../../core/notification/notification.service';
import { ConfirmService } from '../../ui/confirm-dialog/confirm.service';


import { Button } from '../../ui/button/button';
import { Icon } from '../../ui/icon/icon';
import { Segmented } from '../../ui/segmented/segmented';

@Component({
  selector: 'app-news-queue',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Button,
    Icon,
    Segmented,
    FormsModule,
    TranslocoDirective,
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
  ],
  templateUrl: './news-queue.html',
  styleUrl: './news-queue.scss',
})
export class NewsQueue {
  private readonly notification = inject(NotificationService);
  private confirm = inject(ConfirmService);
  private readonly transloco = inject(TranslocoService);

  readonly items = input.required<NewsItem[]>();
  /** Breaking passes the hard limit. Ticker passes null (no limit). */
  readonly maxChars = input<number | null>(null);
  readonly onAir = input(false);
  readonly itemsChange = output<NewsItem[]>();

  insertOptions() {
    return [
      { value: 'top' as const, label: this.transloco.translate('panel.news.top') },
      { value: 'after' as const, label: this.transloco.translate('panel.news.after') },
      { value: 'bottom' as const, label: this.transloco.translate('panel.news.bottom') },
    ];
  }

  lineNo(index: number): string {
    return formatNumber(index + 1, this.transloco.getActiveLang());
  }

  countLabel(used: number, max: number): string {
    const lang = this.transloco.getActiveLang();
    return this.transloco.translate('panel.news.count', {
      used: formatNumber(used, lang),
      max: formatNumber(max, lang),
    });
  }

  limitLabel(max: number): string {
    const lang = this.transloco.getActiveLang();
    return this.transloco.translate('panel.news.limit', {
      max: formatNumber(max, lang),
      warn: formatNumber(this.warnAt, lang),
    });
  }
  readonly selectedId = signal<string | null>(null);
  readonly editingId = signal<string | null>(null);
  readonly notice = signal('');

  lineText = '';
  bulkText = '';
  editText = '';
  insertAt: NewsInsertAt = 'bottom';

  readonly charCount = newsCharCount;
  readonly isTight = breakingTextIsTight;

  addLine(event?: Event): void {
    event?.preventDefault();
    const text = this.lineText.trim();
    if (!text) return;
    if (!this.accepts(text)) return;
    const item = createNewsItem(text);
    this.publish(insertNewsItems(this.items(), [item], this.insertAt, this.selectedId()));
    this.lineText = '';
    this.selectedId.set(item.id);
    this.notice.set('');
  }

  appendBulk(): void {
    this.loadText(this.bulkText, false);
  }

  replaceAll(): void {
    this.loadText(this.bulkText, true);
  }

  onFile(event: Event): void {
    const inputEl = event.target;
    if (!(inputEl instanceof HTMLInputElement) || !inputEl.files?.length) return;
    const file = inputEl.files[0];
    inputEl.value = '';
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        this.notification.handleError(this.transloco.translate('panel.errors.scriptRead'));
        return;
      }
      this.loadText(reader.result, false);
    };
    reader.onerror = () =>
      this.notification.handleError(this.transloco.translate('panel.errors.scriptRead'));
    reader.readAsText(file);
  }

  async clearAll(): Promise<void> {
    if (this.items().length === 0) return;
    const confirmed = await this.confirm.confirm({
      title: this.transloco.translate('panel.confirm.clearNews'),
      message: this.transloco.translate('panel.confirm.clearNewsMessage'),
      confirmLabel: this.transloco.translate('panel.confirm.delete'),
      destructive: true,
    });
    if (!confirmed) return;
    this.selectedId.set(null);
    this.editingId.set(null);
    this.notice.set('');
    this.publish([]);
  }

  beginEdit(item: NewsItem, event: Event): void {
    event.stopPropagation();
    this.selectedId.set(item.id);
    this.editingId.set(item.id);
    this.editText = item.text;
  }

  cancelEdit(event?: Event): void {
    event?.stopPropagation();
    this.editingId.set(null);
  }

  commitEdit(mode: 'now' | 'next', event?: Event): void {
    event?.preventDefault();
    event?.stopPropagation();
    const id = this.editingId();
    if (!id) return;
    const text = this.editText.trim();
    if (!text) {
      this.notification.handleError(this.transloco.translate('panel.errors.newsText'));
      return;
    }
    if (!this.accepts(text)) return;
    const current = this.items().find((item) => item.id === id);
    if (current && current.text === text) {
      this.editingId.set(null);
      return;
    }
    const apply = this.onAir() ? mode : 'now';
    this.publish(editNewsItem(this.items(), id, text, apply));
    this.editingId.set(null);
    this.notice.set('');
  }

  toggleEnabled(item: NewsItem, event: Event): void {
    event.stopPropagation();
    this.publish(
      this.items().map((row) =>
        row.id === item.id ? { ...row, enabled: !row.enabled } : row,
      ),
    );
  }

  move(index: number, delta: number, event: Event): void {
    event.stopPropagation();
    const target = index + delta;
    const next = [...this.items()];
    if (target < 0 || target >= next.length) return;
    const [row] = next.splice(index, 1);
    if (!row) return;
    next.splice(target, 0, row);
    this.publish(next);
  }

  remove(item: NewsItem, event: Event): void {
    event.stopPropagation();
    this.publish(this.items().filter((row) => row.id !== item.id));
    if (this.selectedId() === item.id) this.selectedId.set(null);
    if (this.editingId() === item.id) this.editingId.set(null);
  }

  onDrop(event: CdkDragDrop<NewsItem[]>): void {
    const next = [...this.items()];
    moveItemInArray(next, event.previousIndex, event.currentIndex);
    this.publish(next);
  }

  onInsert(value: string): void {
    if (value === 'top' || value === 'after' || value === 'bottom') {
      this.insertAt = value;
    }
  }

  private publish(items: NewsItem[]): void {
    this.itemsChange.emit(items);
  }

  private accepts(text: string): boolean {
    const max = this.maxChars();
    if (max != null && newsCharCount(text) > max) {
      this.notification.handleError(
        this.transloco.translate('panel.errors.breakingLength', {
          max: formatNumber(max, this.transloco.getActiveLang()),
        }),
      );
      return false;
    }
    return true;
  }

  private loadText(raw: string, replace: boolean): void {
    const max = this.maxChars();
    const parsed = parseNewsLines(raw, max);
    const skip =
      max != null && parsed.skipped.length > 0 ? this.skipText(parsed.skipped, max) : '';
    if (parsed.accepted.length === 0) {
      if (skip) this.notification.handleError(skip);
      else if (replace) this.notification.handleError(this.transloco.translate('panel.errors.newsOne'));
      this.notice.set(skip);
      return;
    }
    const incoming = parsed.accepted.map((text) => createNewsItem(text));
    const next = replace
      ? incoming
      : insertNewsItems(this.items(), incoming, this.insertAt, this.selectedId());
    this.publish(next);
    this.bulkText = '';
    this.notice.set(skip);
    if (skip) {
      const count = formatNumber(parsed.accepted.length, this.transloco.getActiveLang());
      this.notification.showSuccess(
        this.transloco.translate(replace ? 'panel.news.loadedSkip' : 'panel.news.addedSkip', {
          count,
          skip,
        }),
      );
    }
    if (replace) this.selectedId.set(incoming[0]?.id ?? null);
  }

  readonly warnAt = BREAKING_WARN_CHARS;

  private skipText(skipped: readonly number[], max: number): string {
    const lang = this.transloco.getActiveLang();
    const shown = skipped.slice(0, 12).map((line) => formatNumber(line, lang));
    const extra = skipped.length > 12 ? skipped.length - 12 : 0;
    const list =
      extra > 0 ? `${shown.join(', ')} +${formatNumber(extra, lang)}` : shown.join(', ');
    return this.transloco.translate('panel.news.skipped', {
      count: formatNumber(skipped.length, lang),
      noun: this.transloco.translate(
        skipped.length === 1 ? 'panel.news.line' : 'panel.news.linesNoun',
      ),
      max: formatNumber(max, lang),
      list,
    });
  }
}
