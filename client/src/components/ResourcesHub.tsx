import { ArrowLeft, Award, Download, FileText, Printer, ShieldCheck } from 'lucide-react';
import { getVisibleModules } from '@learn-about-ai/shared';
import {
  buildMasteryCertificateSvg,
  DOWNLOADABLE_RESOURCES,
  openPrintableHandout,
  triggerFileDownload,
} from '../data/resources';
import type { Profile, ProgressSnapshot } from '@learn-about-ai/shared';
import { RichInline } from './RichText';

interface ResourcesHubProps {
  profile: Profile | null;
  progress: ProgressSnapshot;
  onBack: () => void;
}

export function ResourcesHub({ profile, progress, onBack }: ResourcesHubProps) {
  const visibleModules = getVisibleModules(profile);
  const masteredModules = visibleModules.filter((m) => progress.modules[m.id]?.mastered);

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
    const payload = {
      exportedAt: new Date().toISOString(),
      profile,
      progress,
    };
    const safeSlug = profile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'learner';
    triggerFileDownload(
      `LearnAboutAI-Progress-${safeSlug}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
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
          Save cheat sheets, print reference posters, grab a starter <code>AGENTS.md</code> file for coding projects, or download your personalized Mastery Certificate!
        </p>
      </header>

      {profile && (
        <section className="certificate-banner">
          <div className="cert-info">
            <Award size={32} className="cert-icon" />
            <div>
              <h2>{profile.name}&apos;s Mastery Certificate</h2>
              <p className="muted">
                Currently mastered <strong>{masteredModules.length} of {visibleModules.length}</strong> modules ({profile.readingLevel.toUpperCase()} depth). Download your high-resolution vector certificate anytime—great for printing or celebrating milestones!
              </p>
            </div>
          </div>
          <div className="btn-group">
            <button type="button" className="btn btn-primary" onClick={handleDownloadCertificate}>
              <Download size={15} /> Download Certificate (.svg)
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleDownloadProgressBackup}>
              <ShieldCheck size={14} /> Export Progress (.json)
            </button>
          </div>
        </section>
      )}

      <section className="resources-grid" aria-label="Downloadable guides and templates">
        {DOWNLOADABLE_RESOURCES.map((res) => (
          <article key={res.id} className="resource-card">
            <div className="resource-top">
              <span className="eyebrow-pill">{res.category}</span>
              <FileText size={18} className="muted" />
            </div>
            <h3>{res.title}</h3>
            <p className="muted"><RichInline text={res.subtitle} /></p>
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
