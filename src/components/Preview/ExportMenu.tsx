import { Box, Button, Menu, Portal } from '@chakra-ui/react';
import { PDFDownloadLink } from '@react-pdf/renderer';
import { JSX, useMemo } from 'react';
import { BsFiletypeDocx, BsFiletypeJson, BsFiletypeTxt } from 'react-icons/bs';
import { BsFiletypePdf } from 'react-icons/bs';
import { PiExportLight } from 'react-icons/pi';

import { useResume } from '../../hooks/useResume';
import { downloadBlob, resumeExportFileName } from '../../utils/download';
import { exportResumeAsJson } from '../../utils/json-export';
import { exportResumeAsText } from '../../utils/text-export';

const ExportMenu = ({
  template,
  resumeName,
  compact = false,
}: {
  template: JSX.Element;
  resumeName: string;
  /** Drop the label — the mobile header has no room for it. */
  compact?: boolean;
}) => {
  const { resume, settings } = useResume();

  const handleJsonExport = () => {
    exportResumeAsJson(resume, exportFileName, {
      name: resumeName,
      settings,
    });
  };

  const handleDocxExport = async () => {
    try {
      const { renderResumeDocx } = await import('../../utils/docx-export');
      downloadBlob(
        await renderResumeDocx({ resume, settings }),
        `${exportFileName}.docx`
      );
    } catch (error) {
      console.error('Could not export the resume as a Word document:', error);
    }
  };

  const handleTextExport = () => {
    exportResumeAsText(resume, exportFileName);
  };

  const exportFileName = useMemo(
    () => resumeExportFileName(resumeName, resume),
    [resume, resumeName]
  );
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <Button
          size="sm"
          colorPalette="gray"
          variant="subtle"
          px={compact ? 2 : undefined}
          aria-label={compact ? 'Export' : undefined}
          title={compact ? 'Export' : undefined}
        >
          {!compact && 'Export'}
          <PiExportLight size={24} />
        </Button>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content>
            <PDFDownloadLink
              document={template}
              fileName={`${exportFileName}.pdf`}
            >
              <Menu.Item value="export-pdf">
                <Box display="flex" alignItems="center" gap={2}>
                  <BsFiletypePdf size={20} />
                  PDF
                </Box>
              </Menu.Item>
            </PDFDownloadLink>
            <Menu.Item value="export-docx" asChild onClick={handleDocxExport}>
              <Box display="flex" alignItems="center" gap={2}>
                <BsFiletypeDocx size={20} />
                DOCX
              </Box>
            </Menu.Item>
            <Menu.Item value="export-json" asChild onClick={handleJsonExport}>
              <Box display="flex" alignItems="center" gap={2}>
                <BsFiletypeJson size={20} />
                JSON
              </Box>
            </Menu.Item>
            <Menu.Item value="export-text" asChild onClick={handleTextExport}>
              <Box display="flex" alignItems="center" gap={2}>
                <BsFiletypeTxt size={20} />
                TXT
              </Box>
            </Menu.Item>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
};

export default ExportMenu;
