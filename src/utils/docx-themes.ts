import { AccentPalette } from '../templates/accents';

/** Every measurement here is in points, matching the PDF templates. */
export interface DocxTextStyle {
  size: number;
  color: string;
  font?: string;
  bold?: boolean;
  caps?: boolean;
  tracking?: number;
  /** A multiple of the font size, as in the templates' `lineHeight`. */
  lineHeight?: number;
  /** Space above. Nothing sets space below, so gaps never double up. */
  before?: number;
  /** A solid bar under the line. */
  bar?: { color: string; size: number };
}

type DocxStyleName =
  | 'name'
  | 'label'
  | 'contact'
  | 'summary'
  | 'section'
  | 'entryTitle'
  | 'entryDates'
  | 'entryMeta'
  | 'entryBody'
  | 'bullet'
  | 'skillName'
  | 'skillKeywords';

/**
 * How a template looks in Word. A template is data here rather than a second
 * renderer, so a new section is written once, in `docx-export.ts`.
 */
export interface DocxTheme {
  font: string;
  color: string;
  linkColor: string;
  pagePadding: number;
  styles: Record<DocxStyleName, DocxTextStyle>;
  /** `spread` spaces contact details across the line; `dots` separates them. */
  contact: 'spread' | 'dots';
  separatorColor: string;
  dateSeparator: string;
  bullet: { text: string; color: string; indent: number };
  /**
   * Keywords sit beside their group's name or under it, always as a comma list:
   * boxed tags lose their borders outside Word, and the words then run together.
   */
  skills: { layout: 'rail'; railWidth: number } | { layout: 'stacked' };
  entryGap: number;
  /** Space between a section heading and its first entry. */
  headingGap: number;
}

// Fonts are stand-ins found on both macOS and Windows: the templates' own web
// fonts aren't embedded, and Word's own (Calibri, Consolas) turn into Times on
// a Mac without Office.
// Word has no weights between regular and bold, so light and medium become
// regular and semibold becomes bold.

const monoTheme = (): DocxTheme => ({
  font: 'Arial',
  color: '#3f3f46',
  linkColor: '#3f3f46',
  pagePadding: 58,
  styles: {
    name: { size: 29, color: '#18181b', caps: true, tracking: 1 },
    label: {
      size: 8.5,
      color: '#52525b',
      caps: true,
      tracking: 2.4,
      before: 9,
    },
    contact: { size: 9, color: '#71717a', before: 13 },
    summary: { size: 10, color: '#3f3f46', lineHeight: 1.6, before: 14 },
    section: {
      size: 9.5,
      color: '#18181b',
      bold: true,
      caps: true,
      tracking: 2.4,
      before: 26,
    },
    entryTitle: { size: 11, color: '#18181b', bold: true },
    entryDates: { size: 9, color: '#71717a', tracking: 0.2 },
    entryMeta: { size: 9.5, color: '#52525b', before: 2.5 },
    entryBody: { size: 9.5, color: '#3f3f46', lineHeight: 1.5, before: 5 },
    bullet: { size: 9.5, color: '#3f3f46', lineHeight: 1.5, before: 4 },
    skillName: {
      size: 8.5,
      color: '#18181b',
      bold: true,
      caps: true,
      tracking: 0.8,
    },
    skillKeywords: { size: 10, color: '#3f3f46', lineHeight: 1.55 },
  },
  contact: 'dots',
  separatorColor: '#a1a1aa',
  dateSeparator: ' – ',
  bullet: { text: '–', color: '#a1a1aa', indent: 13 },
  skills: { layout: 'rail', railWidth: 0.32 },
  entryGap: 14,
  headingGap: 12,
});

// The line heights are Poppins' natural one, which Arial doesn't share.
const duoTheme = (accent: AccentPalette): DocxTheme => ({
  font: 'Arial',
  color: '#3f3f46',
  linkColor: '#a1a1aa',
  pagePadding: 40,
  styles: {
    name: {
      size: 24,
      color: '#3f3f46',
      font: 'Courier New',
      bold: true,
      bar: { color: accent.soft, size: 10 },
    },
    label: { size: 12, color: '#a1a1aa', caps: true, before: 2 },
    contact: { size: 10, color: '#a1a1aa', before: 8 },
    summary: { size: 10, color: '#3f3f46', lineHeight: 1.5, before: 18 },
    section: {
      size: 16,
      color: '#3f3f46',
      font: 'Courier New',
      bold: true,
      before: 18,
      bar: { color: accent.soft, size: 6 },
    },
    entryTitle: { size: 10, color: '#3f3f46', bold: true },
    entryDates: { size: 10, color: '#a1a1aa' },
    entryMeta: { size: 10, color: '#a1a1aa' },
    entryBody: { size: 10, color: '#3f3f46', lineHeight: 1.5, before: 6 },
    bullet: { size: 10, color: '#3f3f46', lineHeight: 1.5, before: 6 },
    skillName: { size: 10, color: '#3f3f46', bold: true },
    skillKeywords: { size: 10, color: '#3f3f46', before: 4 },
  },
  contact: 'spread',
  separatorColor: '#a1a1aa',
  dateSeparator: ' - ',
  bullet: { text: '→', color: accent.muted, indent: 18 },
  skills: { layout: 'stacked' },
  entryGap: 14,
  headingGap: 12,
});

const themes: Record<string, (accent: AccentPalette) => DocxTheme> = {
  duo: duoTheme,
  mono: monoTheme,
};

/** Templates without a theme of their own yet export in Mono's. */
export const getDocxTheme = (
  templateId: string,
  accent: AccentPalette
): DocxTheme => (themes[templateId] ?? monoTheme)(accent);
