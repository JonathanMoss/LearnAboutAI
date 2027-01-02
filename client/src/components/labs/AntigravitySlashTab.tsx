import { Sparkles } from 'lucide-react';
import { RichInline } from '../RichText';
import type { SlashCmd } from './antigravityLabData';

interface AntigravitySlashTabProps {
  cmdCat: 'All' | SlashCmd['cat'];
  filteredCmds: SlashCmd[];
  selectedCmd: SlashCmd;
  onSelectCategory: (cat: 'All' | SlashCmd['cat']) => void;
  onSelectCommand: (cmd: SlashCmd) => void;
}

export function AntigravitySlashTab({
  cmdCat,
  filteredCmds,
  selectedCmd,
  onSelectCategory,
  onSelectCommand,
}: AntigravitySlashTabProps) {
  return (
    <div className="lab-stack">
      <div className="btn-group">
        {(['All', 'Plan', 'Delegate', 'Session', 'Customize', 'CLI'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            className={`chip-btn ${cmdCat === cat ? 'active' : ''}`}
            onClick={() => onSelectCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="lab-grid">
        <div className="chip-wrap" style={{ alignContent: 'start' }}>
          {filteredCmds.map((c) => (
            <button
              key={c.cmd}
              type="button"
              className={`mode-card ${selectedCmd.cmd === c.cmd ? 'active' : ''}`}
              style={{ width: 'calc(50% - 0.3rem)', minWidth: '170px' }}
              onClick={() => onSelectCommand(c)}
            >
              <strong>
                <code>{c.cmd}</code>
              </strong>
              <span>
                {c.cat} • {c.surfaces}
              </span>
            </button>
          ))}
        </div>

        <div className="control-block">
          <span className="eyebrow-pill">
            {selectedCmd.cat} • {selectedCmd.surfaces}
          </span>
          <h3 style={{ margin: '0.35rem 0 0.25rem' }}>
            <code>{selectedCmd.cmd}</code>
          </h3>
          <p style={{ margin: '0 0 0.65rem', fontSize: '0.9rem' }}>
            <RichInline text={selectedCmd.desc} />
          </p>
          <span className="control-label">Try Prompting:</span>
          <pre className="code-snippet">{selectedCmd.example}</pre>
          <div className="lab-insight">
            <Sparkles size={15} />
            <p>
              Tip: Any custom or plugin skill (<code className="inline-code">SKILL.md</code>) also
              shows up automatically as <code className="inline-code">/&lt;skill-name&gt;</code> in
              your <code className="inline-code">/</code> menu!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
