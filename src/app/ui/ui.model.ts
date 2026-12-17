/** Visual variant of a button. This is styling, not application state. */
export type ButtonVariant = 'default' | 'primary' | 'danger';

export type SpinnerSize = 'sm' | 'md' | 'lg';

export type IconSize = 'sm' | 'md' | 'lg';

export type IconName =
  | 'close'
  | 'check'
  | 'plus'
  | 'chevron-down'
  | 'info'
  | 'check-circle'
  | 'alert'
  | 'play'
  | 'trash'
  | 'arrow-left'
  | 'arrow-right'
  | 'chevron-right'
  | 'search'
  | 'refresh'
  | 'sliders'
  | 'maximize'
  | 'grip'
  | 'cloud-check'
  | 'copy'
  | 'clipboard'
  | 'chevron-up'
  | 'pencil'
  | 'globe';

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Styles the confirm button as destructive. */
  destructive?: boolean;
}
