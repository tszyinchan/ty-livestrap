export enum ToastKind {
  Success = 'success',
  Error = 'error',
  Info = 'info',
}

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
  /** Raw error text. Shown under the translated message, not as the headline. */
  detail?: string;
}
