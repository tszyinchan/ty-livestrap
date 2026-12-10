export enum ToastKind {
  Success = 'success',
  Error = 'error',
  Info = 'info',
}

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}
