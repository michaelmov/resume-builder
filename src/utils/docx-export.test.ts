import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';

import { emptyResume } from '../mocks/empty-resume';
import { resumeMock } from '../mocks/resume.mock';
import { Resume, SectionTypes, Work } from '../types/resume.model';

import { renderResumeDocx } from './docx-export';
import { DEFAULT_SETTINGS } from './resume-settings';

const render = async (resume: Resume, templateId = 'mono') => {
  const blob = await renderResumeDocx({
    resume,
    settings: { ...DEFAULT_SETTINGS, templateId },
  });
  const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
  const read = (path: string) => strFromU8(files[path]);
  return {
    body: read('word/document.xml'),
    links: read('word/_rels/document.xml.rels'),
  };
};

const work = (overrides: Partial<Work> = {}): Work => ({
  name: 'Acme',
  position: 'Engineer',
  url: 'acme.com/',
  startDate: new Date(2020, 0, 1),
  endDate: new Date(2022, 5, 1),
  isPresent: false,
  summary: '',
  highlights: [{ value: 'Shipped a feature' }],
  ...overrides,
});

describe('renderResumeDocx', () => {
  it('follows the section order and custom titles', async () => {
    const { body } = await render({
      ...emptyResume(),
      work: [work()],
      skills: [{ name: 'Languages', level: '', keywords: [{ value: 'Go' }] }],
      references: [{ name: 'Hidden Person', reference: '' }],
      sectionOrder: [SectionTypes.Work, SectionTypes.Skills],
      sectionTitles: { [SectionTypes.Work]: 'Experience' },
    });

    expect(body.indexOf('Experience')).toBeGreaterThan(-1);
    expect(body.indexOf('Experience')).toBeLessThan(body.indexOf('Languages'));
    expect(body).not.toContain('Work Experience');
    expect(body).not.toContain('Hidden Person');
  });

  it('marks up sections, entries, and bullets with Word styles', async () => {
    const { body } = await render({
      ...emptyResume(),
      work: [work()],
      sectionOrder: [SectionTypes.Work],
    });

    expect(body).toContain('w:val="Heading1"');
    expect(body).toContain('w:val="Heading2"');
    expect(body).toContain('w:val="ListBullet"');
  });

  it('links an entry URL, printing it without its scheme', async () => {
    const { body, links } = await render({
      ...emptyResume(),
      work: [work()],
      sectionOrder: [SectionTypes.Work],
    });

    expect(links).toContain('https://acme.com/');
    expect(body).toContain('>acme.com<');
  });

  it('prints Present for a current role', async () => {
    const { body } = await render({
      ...emptyResume(),
      work: [work({ isPresent: true, endDate: '' })],
      sectionOrder: [SectionTypes.Work],
    });

    expect(body).toContain('Jan 2020 – Present');
  });

  it('keeps line breaks and escapes markup', async () => {
    const { body } = await render({
      ...emptyResume(),
      work: [work({ summary: 'R&D <lead>\nSecond line' })],
      sectionOrder: [SectionTypes.Work],
    });

    expect(body).toContain('R&amp;D &lt;lead&gt;');
    expect(body).toMatch(/<w:br\/>.*Second line/);
  });

  it.each(['duo', 'linea', 'aria', 'folio', 'mono'])(
    'renders the sample resume with the %s template',
    async (templateId) => {
      const { body } = await render(resumeMock, templateId);

      expect(body).toContain(resumeMock.basics.name);
    }
  );
});
