import { AVATAR_OPTIONS, PROFILE_COLORS } from '@learn-about-ai/shared';
import type { Profile, ReadingLevel } from '@learn-about-ai/shared';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { api } from '../api/client';
import { ModalDialog } from './ModalDialog';

export const LEVEL_META: Record<ReadingLevel, { label: string; hint: string }> = {
  explorer: { label: 'Explorer', hint: 'Ages ~11–14 • Visual analogies & crisp stories' },
  standard: { label: 'Standard', hint: 'Teens & Adults • Clear everyday depth' },
  pro: { label: 'Pro', hint: 'Technical, architectural & workplace depth' },
};

interface ProfileFormModalProps {
  open: boolean;
  editing: Profile | null;
  preset: 'kid' | 'adult';
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function ProfileFormModal({
  open,
  editing,
  preset,
  onClose,
  onSaved,
}: ProfileFormModalProps) {
  const [name, setName] = useState(editing?.name ?? '');
  const [avatar, setAvatar] = useState(editing?.avatar ?? (preset === 'kid' ? 'fox' : 'rocket'));
  const [color, setColor] = useState(
    editing?.color ?? (preset === 'kid' ? '#10b981' : PROFILE_COLORS[0])
  );
  const [readingLevel, setReadingLevel] = useState<ReadingLevel>(
    editing?.readingLevel ?? (preset === 'kid' ? 'explorer' : 'standard')
  );
  const [includeCorporate, setIncludeCorporate] = useState(
    editing?.includeCorporate ?? preset !== 'kid'
  );
  const [includeCoding, setIncludeCoding] = useState(editing?.includeCoding ?? true);
  const [includeAntigravity, setIncludeAntigravity] = useState(
    editing?.includeAntigravity ?? preset !== 'kid'
  );
  const [pin, setPin] = useState('');
  const [clearPin, setClearPin] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim()) {
      setFormError('Please enter a name.');
      return;
    }
    if (pin.trim() && !/^\d{4}$/.test(pin.trim())) {
      setFormError('PIN must be exactly 4 digits (or leave blank).');
      return;
    }

    setSaving(true);
    try {
      const common = {
        name: name.trim(),
        avatar,
        color,
        readingLevel,
        includeCorporate,
        includeCoding,
        includeAntigravity,
        ...(pin.trim() ? { pin: pin.trim() } : {}),
      };
      if (editing) {
        await api.updateProfile(editing.id, { ...common, ...(clearPin ? { clearPin: true } : {}) });
      } else {
        await api.createProfile(common);
      }
      await onSaved();
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProfile = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await api.deleteProfile(editing.id);
      await onSaved();
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to delete profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      title={editing ? `Edit Profile: ${editing.name}` : 'Add Family Member'}
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={handleSaveProfile}>
        <div className="form-field">
          <label htmlFor="prof-name">Display Name</label>
          <input
            id="prof-name"
            type="text"
            className="text-input"
            maxLength={32}
            placeholder="e.g. Alex, Sam, Mum, Dad"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            required
          />
        </div>

        <div className="form-field">
          <span className="control-label">Avatar &amp; Accent Color</span>
          <div className="avatar-picker-row">
            {AVATAR_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`avatar-opt ${avatar === opt.id ? 'selected' : ''}`}
                onClick={() => setAvatar(opt.id)}
                title={opt.label}
              >
                {opt.emoji}
              </button>
            ))}
          </div>
          <div className="color-picker-row">
            {PROFILE_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                className={`color-dot ${color === hex ? 'selected' : ''}`}
                style={{ backgroundColor: hex }}
                onClick={() => setColor(hex)}
                aria-label={`Accent color ${hex}`}
              />
            ))}
          </div>
        </div>

        <div className="form-field">
          <span className="control-label">
            Default Reading Depth (can change anytime in lessons)
          </span>
          <div className="radio-stack">
            {(['explorer', 'standard', 'pro'] as ReadingLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                className={`mode-card ${readingLevel === lvl ? 'active' : ''}`}
                onClick={() => setReadingLevel(lvl)}
              >
                <strong>{LEVEL_META[lvl].label}</strong>
                <span>{LEVEL_META[lvl].hint}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="form-field">
          <span className="control-label">Optional Applied Tracks</span>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={includeCorporate}
              onChange={(e) => setIncludeCorporate(e.target.checked)}
            />
            <span>Include Corporate AI &amp; Safeguards track (Module 9)</span>
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={includeCoding}
              onChange={(e) => setIncludeCoding(e.target.checked)}
            />
            <span>Include AI-Assisted Coding Best Practices track (Module 10)</span>
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={includeAntigravity}
              onChange={(e) => setIncludeAntigravity(e.target.checked)}
            />
            <span>Include Using Google Antigravity track (Module 12 — Optional)</span>
          </label>
        </div>

        <div className="form-field">
          <label htmlFor="prof-pin">
            Optional 4-Digit PIN {editing?.hasPin ? '(leave blank to keep current PIN)' : ''}
          </label>
          <input
            id="prof-pin"
            type="password"
            inputMode="numeric"
            pattern="\d{4}"
            maxLength={4}
            className="text-input pin-input"
            placeholder="••••"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
          />
          {editing?.hasPin && (
            <label className="checkbox-row compact">
              <input
                type="checkbox"
                checked={clearPin}
                onChange={(e) => setClearPin(e.target.checked)}
              />
              <span>Remove PIN protection</span>
            </label>
          )}
        </div>

        {formError && <p className="error-banner">{formError}</p>}

        {editing && confirmDelete && (
          <div className="callout warning compact" role="alert">
            <strong>Delete {editing.name}&apos;s profile?</strong> All section progress and mastery
            badges for this profile will be permanently removed.
            <div className="btn-group" style={{ marginTop: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={saving}
                onClick={handleDeleteProfile}
              >
                Confirm Delete
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={saving}
                onClick={() => setConfirmDelete(false)}
              >
                Keep Profile
              </button>
            </div>
          </div>
        )}

        <div className="dialog-actions">
          {editing && !confirmDelete && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={saving}
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 size={14} /> Delete
            </button>
          )}
          <div className="spacer" />
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Profile'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
