import { type Profile, type ProgressSnapshot, getVisibleModules } from '@learn-about-ai/shared';
import { ArrowLeft, Award, Download, FileText, Printer, ShieldCheck, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { api } from '../api/client';
import {
  DOWNLOADABLE_RESOURCES,
  buildMasteryCertificateSvg,
  openPrintableHandout,
  triggerFileDownload,
} from '../data/resources';
import { ModalDialog } from './ModalDialog';
import { RichInline } from './RichText';

interface ResourcesHubProps {
  profile: Profile | null;
  progress: ProgressSnapshot;
  onBack: () => void;
  onProgressImported?: (next: ProgressSnapshot) => void;
}

interface PendingImportPreview {
  raw: unknown;
  sectionCount: number;
  masteredCount: number;
  filename: string;
}

function summarizeImport(raw: unknown): { sectionCount: number; masteredCount: number } | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const rec = raw as Record<string, unknown>;
  const root =
    typeof rec.progress === 'object' && rec.progress !== null && !Array.isArray(rec.progress)
      ? (rec.progress as Record<string, unknown>)
      : rec;
  if (
    typeof root.completedSections !== 'object' ||
    root.completedSections === null ||
    typeof root.modules !== 'object' ||
    root.modules === null
  ) {
    return null;
  }
  const sectionCount = Object.values(
    root.completedSections as Record<string, unknown>
  ).reduce<number>((acc, val) => acc + (Array.isArray(val) ? val.length : 0), 0);
  const masteredCount = Object.values(root.modules as Record<string, unknown>).filter(
    (val) =>
      typeof val === 'object' && val !== null && Boolean((val as { mastered?: unknown }).mastered)
  ).length;
  return { sectionCount, masteredCount };
}

export function ResourcesHub({ profile, progress, onBack, onProgressImported }: ResourcesHubProps) {
  const visibleModules = getVisibleModules(profile);
  const masteredModules = visibleModules.filter((m) => progress.modules[m.id]?.mastered);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importPreview, setImportPreview] = useState<PendingImportPreview | null>(null);
  const [importStatus, setImportStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(
    null
  );
  const [importing, setImporting] = useState(false);

  const handleDownloadCertificate = () => {
    if (!profile) return;
    const svg = buildMasteryCertificateSvg(profile, masteredModules, visibleModules.length);
    const safeSlug = profile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'learner';
    triggerFileDownload(
      `LearnAboutAI-Certificate-${safeSlug}.svg`,
      svg,
      'image/svg+xml;charset=utf-8'
    );
  };

  const handleDownloadProgressBackup = () => {
    if (!profile) return;
    const payload = { exportedAt: new Date().toISOString(), profile, progress };
    const safeSlug = profile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'learner';
    triggerFileDownload(
      `LearnAboutAI-Progress-${safeSlug}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportStatus(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());
      const summary = summarizeImport(parsed);
      if (!summary) {
        setImportStatus({
          kind: 'error',
          text: 'File does not look like a LearnAboutAI progress export.',
        });
        return;
      }
      setImportPreview({ raw: parsed, filename: file.name, ...summary });
    } catch {
      setImportStatus({ kind: 'error', text: 'Could not read JSON backup file.' });
    }
  };

  const handleConfirmImport = async () => {
    if (!profile || !importPreview) return;
    setImporting(true);
    setImportStatus(null);
    try {
      const res = await api.importProgress(profile.id, importPreview.raw);
      onProgressImported?.(res.progress);
      setImportPreview(null);
      setImportStatus({
        kind: 'ok',
        text: `Progress restored from ${importPreview.filename}.`,
      });
    } catch (err) {
      setImportStatus({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to import progress backup.',
      });
    } finally {
      setImporting(false);
    }
  };

  return (
    <main className="page-container">
      <div className="module-topbar">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
          <ArrowLeft size={15} /> Back
        </button>
      </div>

      <header className="module-header-card">
        <span className="eyebrow-pill">
          <Download size={14} /> Printable Handouts, Templates &amp; Certificates
        </span>
        <h1>Downloadable Family AI Toolkit</h1>
        <p>
          Save cheat sheets, print reference posters, grab a starter <code>AGENTS.md</code> file for
          coding projects, or download your personalized Mastery Certificate!
        </p>
      </header>

      {profile && (
        <section className="certificate-banner">
          <div className="cert-info">
            <Award size={32} className="cert-icon" />
            <div>
              <h2>{profile.name}&apos;s Mastery Certificate</h2>
              <p className="muted">
                Currently mastered{' '}
                <strong>
                  {masteredModules.length} of {visibleModules.length}
                </strong>{' '}
                modules ({profile.readingLevel.toUpperCase()} depth). Download your high-resolution
                vector certificate anytime—great for printing or celebrating milestones!
              </p>
            </div>
          </div>
          <div className="btn-group">
            <button type="button" className="btn btn-primary" onClick={handleDownloadCertificate}>
              <Download size={15} /> Download Certificate (.svg)
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleDownloadProgressBackup}
            >
              <ShieldCheck size={14} /> Export Progress (.json)
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={14} /> Import Progress (.json)
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              aria-label="Import progress backup JSON file"
              hidden
              onChange={handleFileSelected}
            />
          </div>
          {importStatus && (
            <p
              className={importStatus.kind === 'error' ? 'error-banner' : 'status-pill mastered'}
              role="status"
            >
              {importStatus.text}
            </p>
          )}
        </section>
      )}

      <ModalDialog
        open={Boolean(importPreview)}
        title="Restore Progress Backup?"
        onClose={() => setImportPreview(null)}
      >
        {importPreview && (
          <div className="modal-form">
            <p>
              Replace <strong>{profile?.name}</strong>&apos;s saved sections and module mastery
              state with <code>{importPreview.filename}</code>?
            </p>
            <p className="muted">
              Preview: <strong>{importPreview.sectionCount}</strong> completed section(s) and{' '}
              <strong>{importPreview.masteredCount}</strong> mastered module(s).
            </p>
            <div className="dialog-actions">
              <div className="spacer" />
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setImportPreview(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={importing}
                onClick={handleConfirmImport}
              >
                {importing ? 'Restoring...' : 'Confirm Restore'}
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      <section className="resources-grid" aria-label="Downloadable guides and templates">
        {DOWNLOADABLE_RESOURCES.map((res) => (
          <article key={res.id} className="resource-card">
            <div className="resource-top">
              <span className="eyebrow-pill">{res.category}</span>
              <FileText size={18} className="muted" />
            </div>
            <h3>{res.title}</h3>
            <p className="muted">
              <RichInline text={res.subtitle} />
            </p>
            <div className="resource-actions">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => triggerFileDownload(res.filename, res.content, res.mime)}
              >
                <Download size={14} /> Download ({res.filename.endsWith('.md') ? '.md' : 'file'})
              </button>
              {res.printable && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => openPrintableHandout(res.title, res.content)}
                >
                  <Printer size={14} /> Print / PDF
                </button>
              )}
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
