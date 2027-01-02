import { renderMarkdownToHtml } from '@learn-about-ai/shared';
import { buildMasteryCertificateSvg } from '../utils/certificate.ts';
import {
  buildModuleStudyGuide,
  openPrintableHandout,
  triggerFileDownload,
} from '../utils/printableHandout.ts';
import { CORE_DOWNLOADABLE_RESOURCES } from './resourcesCoreGuides.ts';
import { DEV_DOWNLOADABLE_RESOURCES } from './resourcesDevGuides.ts';

export interface DownloadableResource {
  id: string;
  title: string;
  subtitle: string;
  category: 'Family Guide' | 'Home Lab' | 'Safety' | 'Coding' | 'Maker Projects';
  filename: string;
  mime: string;
  printable: boolean;
  content: string;
}

export const DOWNLOADABLE_RESOURCES: DownloadableResource[] = [
  ...CORE_DOWNLOADABLE_RESOURCES,
  ...DEV_DOWNLOADABLE_RESOURCES,
];

export {
  buildMasteryCertificateSvg,
  buildModuleStudyGuide,
  openPrintableHandout,
  renderMarkdownToHtml,
  triggerFileDownload,
};
