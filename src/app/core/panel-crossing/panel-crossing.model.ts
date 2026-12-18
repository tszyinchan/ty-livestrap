/** Continue label on the narrow-screen Panel notice. */
export enum PanelNoticeContinue {
  SignIn = 'signIn',
  EnterPanel = 'enterPanel',
}

export interface PanelEntryNoticeData {
  continueKind: PanelNoticeContinue;
}

export interface PanelEntryNoticeResult {
  continued: boolean;
  remember: boolean;
}
