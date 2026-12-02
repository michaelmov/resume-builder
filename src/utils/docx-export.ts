import {
  BorderStyle,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  IParagraphOptions,
  LevelFormat,
  LineRuleType,
  Packer,
  Paragraph,
  ParagraphChild,
  Tab,
  TabStopType,
  TextRun,
  UnderlineType,
} from 'docx';

import { templates } from '../templates';
import { getAccent } from '../templates/accents';
import { getMarginScale } from '../templates/margins';
import { ResumeDocument } from '../types/resume-library';
import {
  getSectionTitle,
  resolveSectionOrder,
  Resume,
  SectionTypes,
  Work,
} from '../types/resume.model';

import { formatDate } from './date-utilities';
import { DocxTextStyle, DocxTheme, getDocxTheme } from './docx-themes';
import { formatScore } from './education-utilities';
import { displayUrl, ensureProtocol } from './url-utilities';

// Import this module with `import()`: it pulls in the `docx` library, which
// only someone exporting to Word should have to download.

const A4 = { width: 11906, height: 16838 };
const BULLETS = 'resume-bullets';

const twips = (points: number) => Math.round(points * 20);
const halfPoints = (points: number) => Math.round(points * 2);

interface EntryBlock {
  kind: 'entry';
  title?: string;
  dates?: string;
  meta?: string;
  url?: string;
  body?: string;
  highlights?: string[];
}

interface GroupBlock {
  kind: 'group';
  name: string;
  keywords: string[];
}

type Block = EntryBlock | GroupBlock;

// What each section says, mirroring the PDF templates.
const sectionBlocks = (
  resume: Resume,
  type: SectionTypes,
  dateSeparator: string
): Block[] => {
  const date = (value?: Date | string) => (value ? formatDate(value) : '');
  const range = (start: string, end: string) =>
    [start, end].filter(Boolean).join(dateSeparator);
  const group = (item: {
    name: string;
    keywords?: { value: string }[];
  }): Block => ({
    kind: 'group',
    name: item.name,
    keywords: (item.keywords ?? []).map((keyword) => keyword.value),
  });
  const job = (item: Work, title?: string): Block => ({
    kind: 'entry',
    title,
    dates: range(
      date(item.startDate),
      item.isPresent ? 'Present' : date(item.endDate)
    ),
    meta: item.position,
    url: item.url,
    body: item.summary,
    highlights: item.highlights?.map((highlight) => highlight.value),
  });

  switch (type) {
    case SectionTypes.Skills:
      return resume.skills.map(group);
    case SectionTypes.Interests:
      return resume.interests.map(group);
    case SectionTypes.Work:
      return resume.work.map((item) => job(item, item.name));
    case SectionTypes.Volunteer:
      return resume.volunteer.map((item) =>
        job(item, item.organization || item.name)
      );
    case SectionTypes.Education:
      return resume.education.map((item) => ({
        kind: 'entry',
        title: item.institution,
        dates: range(date(item.startDate), date(item.endDate)),
        meta: [item.studyType, item.area, formatScore(item.score)]
          .filter(Boolean)
          .join(' · '),
        url: item.url,
      }));
    case SectionTypes.Awards:
      return resume.awards.map((item) => ({
        kind: 'entry',
        title: item.title,
        dates: date(item.date),
        meta: item.awarder,
        body: item.summary,
      }));
    case SectionTypes.Certificates:
      return resume.certificates.map((item) => ({
        kind: 'entry',
        title: item.name,
        dates: date(item.date),
        meta: item.issuer,
        url: item.url,
      }));
    case SectionTypes.Publications:
      return resume.publications.map((item) => ({
        kind: 'entry',
        title: item.name,
        dates: date(item.releaseDate),
        meta: item.publisher,
        url: item.url,
        body: item.summary,
      }));
    case SectionTypes.Languages:
      return resume.languages.map((item) => ({
        kind: 'entry',
        title: item.language,
        meta: item.fluency,
      }));
    case SectionTypes.References:
      return resume.references.map((item) => ({
        kind: 'entry',
        title: item.name,
        body: item.reference,
      }));
    case SectionTypes.Projects:
      return resume.projects.map((item) => ({
        kind: 'entry',
        title: item.name,
        dates: range(date(item.startDate), date(item.endDate) || 'Present'),
        meta: item.type,
        url: item.url,
        body: item.description,
        highlights: item.highlights,
      }));
    default:
      return [];
  }
};

const runStyle = (style: DocxTextStyle) => ({
  size: halfPoints(style.size),
  color: style.color,
  font: style.font,
  bold: style.bold,
  allCaps: style.caps,
  characterSpacing: style.tracking ? twips(style.tracking) : undefined,
});

const paragraphStyle = (style: DocxTextStyle) => ({
  spacing: {
    before: twips(style.before ?? 0),
    after: 0,
    // Word's multiple is of the font's natural line, roughly 1.2 × its size.
    line: style.lineHeight
      ? Math.round((style.lineHeight / 1.2) * 240)
      : undefined,
    lineRule: style.lineHeight ? LineRuleType.AUTO : undefined,
  },
  border: style.bar && {
    bottom: {
      style: BorderStyle.SINGLE,
      color: style.bar.color,
      size: style.bar.size * 8,
      space: 0,
    },
  },
});

/** Text as runs, keeping any line breaks the user typed. */
const textRuns = (text: string): TextRun[] =>
  text
    .split('\n')
    .map((line, index) => new TextRun({ text: line, break: index ? 1 : 0 }));

const link = (url: string, text: string) =>
  new ExternalHyperlink({
    link: ensureProtocol(url.trim()) ?? '',
    children: [new TextRun({ text, style: 'Hyperlink' })],
  });

const headerParagraphs = (
  resume: Resume,
  theme: DocxTheme,
  contentWidth: number
): Paragraph[] => {
  const { basics } = resume;
  const paragraphs: Paragraph[] = [];

  if (basics?.name) {
    paragraphs.push(
      new Paragraph({ text: basics.name, heading: HeadingLevel.TITLE })
    );
  }
  if (basics?.label) {
    paragraphs.push(new Paragraph({ text: basics.label, style: 'Subtitle' }));
  }

  const contact: ParagraphChild[] = [
    basics?.location?.city,
    basics?.phone,
    basics?.email,
  ]
    .filter((value): value is string => Boolean(value))
    .map((text) => new TextRun(text));
  if (basics?.url) contact.push(link(basics.url, basics.url));

  if (contact.length > 0) {
    const spread = theme.contact === 'spread';
    const last = contact.length - 1;
    const separator = () =>
      spread
        ? new TextRun({ children: [new Tab()] })
        : new TextRun({ text: '   ·   ', color: theme.separatorColor });

    paragraphs.push(
      new Paragraph({
        style: 'Contact',
        tabStops: spread
          ? contact.slice(1).map((_, index) => ({
              type: index + 1 === last ? TabStopType.RIGHT : TabStopType.CENTER,
              position: Math.round((contentWidth * (index + 1)) / last),
            }))
          : undefined,
        children: contact.flatMap((child, index) =>
          index ? [separator(), child] : [child]
        ),
      })
    );
  }

  if (basics?.summary) {
    paragraphs.push(
      new Paragraph({ style: 'Summary', children: textRuns(basics.summary) })
    );
  }
  return paragraphs;
};

const entryParagraphs = (
  entry: EntryBlock,
  theme: DocxTheme,
  contentWidth: number,
  before: number
): Paragraph[] => {
  const options: IParagraphOptions[] = [];

  options.push({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: twips(before) },
    tabStops: [{ type: TabStopType.RIGHT, position: contentWidth }],
    children: [
      new TextRun(entry.title ?? ''),
      ...(entry.dates
        ? [
            new TextRun({
              children: [new Tab(), entry.dates],
              style: 'EntryDates',
            }),
          ]
        : []),
    ],
  });

  if (entry.meta || entry.url) {
    options.push({
      style: 'EntryMeta',
      children: [
        ...(entry.meta ? [new TextRun(entry.meta)] : []),
        ...(entry.meta && entry.url ? [new TextRun(' · ')] : []),
        ...(entry.url ? [link(entry.url, displayUrl(entry.url))] : []),
      ],
    });
  }
  const headCount = options.length;

  if (entry.body) {
    options.push({ style: 'EntryBody', children: textRuns(entry.body) });
  }
  entry.highlights?.forEach((highlight) =>
    options.push({
      style: 'ListBullet',
      keepLines: true,
      numbering: { reference: BULLETS, level: 0, custom: true },
      children: textRuns(highlight),
    })
  );

  // The title and role stay with the first line of content. The entry's last
  // paragraph must not, or every entry in a section would chain together.
  return options.map(
    (option, index) =>
      new Paragraph({
        ...option,
        keepNext: index < headCount && index < options.length - 1,
      })
  );
};

const groupParagraphs = (
  group: GroupBlock,
  theme: DocxTheme,
  contentWidth: number,
  before: number
): Paragraph[] => {
  const spacing = { before: twips(before) };
  const { skills } = theme;

  if (skills.layout === 'rail') {
    const rail = Math.round(contentWidth * skills.railWidth);
    return [
      new Paragraph({
        style: 'SkillKeywords',
        spacing,
        keepLines: true,
        indent: { left: rail, hanging: rail },
        tabStops: [{ type: TabStopType.LEFT, position: rail }],
        children: [
          new TextRun({ text: group.name, style: 'SkillName' }),
          new TextRun({
            children: [new Tab(), group.keywords.join(', ')],
          }),
        ],
      }),
    ];
  }

  return [
    new Paragraph({
      style: 'SkillGroup',
      spacing,
      keepNext: group.keywords.length > 0,
      children: [new TextRun({ text: group.name, style: 'SkillName' })],
    }),
    ...(group.keywords.length > 0
      ? [
          new Paragraph({
            style: 'SkillKeywords',
            keepLines: true,
            children: [new TextRun(group.keywords.join(', '))],
          }),
        ]
      : []),
  ];
};

const documentStyles = (theme: DocxTheme) => {
  const { styles } = theme;
  const styled = (style: DocxTextStyle) => ({
    run: runStyle(style),
    paragraph: paragraphStyle(style),
  });
  const named = (id: string, name: string, style: DocxTextStyle) => ({
    id,
    name,
    basedOn: 'Normal',
    quickFormat: true,
    ...styled(style),
  });

  return {
    default: {
      document: { run: { font: theme.font, color: theme.color } },
      title: styled(styles.name),
      heading1: {
        run: runStyle(styles.section),
        paragraph: { ...paragraphStyle(styles.section), keepNext: true },
      },
      heading2: styled(styles.entryTitle),
      hyperlink: {
        run: {
          color: theme.linkColor,
          underline: { type: UnderlineType.NONE },
        },
      },
    },
    paragraphStyles: [
      named('Subtitle', 'Subtitle', styles.label),
      named('Contact', 'Contact', styles.contact),
      named('Summary', 'Summary', styles.summary),
      named('EntryMeta', 'Entry Meta', styles.entryMeta),
      named('EntryBody', 'Entry Body', styles.entryBody),
      named('ListBullet', 'List Bullet', styles.bullet),
      named('SkillGroup', 'Skill Group', styles.skillName),
      named('SkillKeywords', 'Skill Keywords', styles.skillKeywords),
    ],
    characterStyles: [
      {
        id: 'EntryDates',
        name: 'Entry Dates',
        // Switched off explicitly: the run sits inside a bold heading.
        run: { ...runStyle(styles.entryDates), bold: false },
      },
      {
        id: 'SkillName',
        name: 'Skill Name',
        run: runStyle(styles.skillName),
      },
    ],
  };
};

/** Render a resume to an editable Word document in its template's style. */
export const renderResumeDocx = ({
  resume,
  settings,
}: ResumeDocument): Promise<Blob> => {
  const definition =
    templates.find((template) => template.id === settings.templateId) ??
    templates[0];
  const theme = getDocxTheme(
    definition.id,
    getAccent(settings.accentId ?? definition.defaultAccentId)
  );

  const margin = twips(theme.pagePadding * getMarginScale(settings.marginId));
  const contentWidth = A4.width - margin * 2;

  const sections = resolveSectionOrder(resume.sectionOrder).flatMap((type) => [
    new Paragraph({
      text: getSectionTitle(type, resume.sectionTitles),
      heading: HeadingLevel.HEADING_1,
    }),
    ...sectionBlocks(resume, type, theme.dateSeparator).flatMap(
      (block, index) => {
        const before = index ? theme.entryGap : theme.headingGap;
        return block.kind === 'group'
          ? groupParagraphs(block, theme, contentWidth, before)
          : entryParagraphs(block, theme, contentWidth, before);
      }
    ),
  ]);

  const { bullet } = theme;
  return Packer.toBlob(
    new Document({
      title: resume.basics?.name,
      styles: documentStyles(theme),
      numbering: {
        config: [
          {
            reference: BULLETS,
            levels: [
              {
                level: 0,
                format: LevelFormat.BULLET,
                text: bullet.text,
                style: {
                  run: { color: bullet.color },
                  paragraph: {
                    indent: {
                      left: twips(bullet.indent),
                      hanging: twips(bullet.indent),
                    },
                  },
                },
              },
            ],
          },
        ],
      },
      sections: [
        {
          properties: {
            page: {
              size: A4,
              margin: {
                top: margin,
                right: margin,
                bottom: margin,
                left: margin,
              },
            },
          },
          children: [
            ...headerParagraphs(resume, theme, contentWidth),
            ...sections,
          ],
        },
      ],
    })
  );
};
