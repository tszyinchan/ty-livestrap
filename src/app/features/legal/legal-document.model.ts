/** Closed set of inline pieces inside a legal paragraph. */
export enum LegalRunKind {
  Text = 'text',
  Host = 'host',
  Route = 'route',
  Mail = 'mail',
}

export interface LegalText {
  readonly kind: LegalRunKind.Text;
  readonly text: string;
}

/** URL shown as text, not as a link. */
export interface LegalHost {
  readonly kind: LegalRunKind.Host;
  readonly text: string;
}

export interface LegalRoute {
  readonly kind: LegalRunKind.Route;
  readonly text: string;
  readonly path: string;
}

export interface LegalMail {
  readonly kind: LegalRunKind.Mail;
  readonly text: string;
  readonly address: string;
}

export type LegalRun = LegalText | LegalHost | LegalRoute | LegalMail;

export interface LegalParagraph {
  readonly runs: readonly LegalRun[];
}

export interface LegalSection {
  /** Same id in every language. The alignment check names this when a count differs. */
  readonly id: string;
  /** Null for the opening section, which has no heading. */
  readonly heading: string | null;
  readonly paragraphs: readonly LegalParagraph[];
}

export interface LegalDocument {
  readonly title: string;
  readonly updated: string;
  /** Prevailing-language notice, shown under the date. */
  readonly notice: string;
  readonly sections: readonly LegalSection[];
}

export function text(value: string): LegalText {
  return { kind: LegalRunKind.Text, text: value };
}

export function host(value: string): LegalHost {
  return { kind: LegalRunKind.Host, text: value };
}

export function route(label: string, path: string): LegalRoute {
  return { kind: LegalRunKind.Route, text: label, path };
}

export function mail(address: string, label = address): LegalMail {
  return { kind: LegalRunKind.Mail, text: label, address };
}

export function p(...runs: readonly LegalRun[]): LegalParagraph {
  return { runs };
}

export function section(
  id: string,
  heading: string | null,
  paragraphs: readonly LegalParagraph[],
): LegalSection {
  return { id, heading, paragraphs };
}
