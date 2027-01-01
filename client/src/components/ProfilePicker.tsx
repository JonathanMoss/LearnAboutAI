import { useState } from 'react';
import { Edit2, Lock, Plus, Sparkles, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { AVATAR_OPTIONS, getAvatarEmoji, PROFILE_COLORS } from '../data/curriculum';
import type { Profile, ReadingLevel } from '../types/curriculum';
import { ModalDialog } from './ModalDialog';

interface ProfilePickerProps {
  profiles: Profile[];
  onSelectProfile: (profile: Profile) => void;
  onProfilesChanged: () => Promise<void>;
}

const LEVEL_META: Record<ReadingLevel, { label: string; hint: string }> = {
  explorer: { label: 'Explorer', hint: 'Ages ~11–14 • Visual analogies & crisp stories' },
  standard: { label: 'Standard', hint: 'Teens & Adults • Clear everyday depth' },
  pro: { label: 'Pro', hint: 'Technical, architectural & workplace depth' },
};

export function ProfilePicker({
  profiles,
  onSelectProfile,
  onProfilesChanged,
}: ProfilePickerProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('rocket');
  const [color, setColor] = useState(PROFILE_COLORS[0]);
  const [readingLevel, setReadingLevel] = useState<ReadingLevel>('standard');
  const [includeCorporate, setIncludeCorporate] = useState(true);
  const [includeCoding, setIncludeCoding] = useState(true);
  const [includeAntigravity, setIncludeAntigravity] = useState(true);
  const [pin, setPin] = useState('');
  const [clearPin, setClearPin] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // PIN verification dialog
  const [pinTarget, setPinTarget] = useState<Profile | null>(null);
  const [pinAttempt, setPinAttempt] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const openCreateModal = (preset?: 'kid' | 'adult') => {
    setEditing(null);
    setName('');
    setAvatar(preset === 'kid' ? 'fox' : 'rocket');
    setColor(preset === 'kid' ? '#10b981' : '#6366f1');
    setReadingLevel(preset === 'kid' ? 'explorer' : 'standard');
    setIncludeCorporate(preset !== 'kid');
    setIncludeCoding(true);
    setIncludeAntigravity(preset !== 'kid');
    setPin('');
    setClearPin(false);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (p: Profile, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditing(p);
    setName(p.name);
    setAvatar(p.avatar);
    setColor(p.color);
    setReadingLevel(p.readingLevel);
    setIncludeCorporate(p.includeCorporate);
    setIncludeCoding(p.includeCoding);
    setIncludeAntigravity(p.includeAntigravity);
    setPin('');
    setClearPin(false);
    setFormError(null);
    setFormOpen(true);
  };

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
      if (editing) {
        await api.updateProfile(editing.id, {
          name: name.trim(),
          avatar,
          color,
          readingLevel,
          includeCorporate,
          includeCoding,
          includeAntigravity,
          ...(pin.trim() ? { pin: pin.trim() } : {}),
          ...(clearPin ? { clearPin: true } : {}),
        });
      } else {
        await api.createProfile({
          name: name.trim(),
          avatar,
          color,
          readingLevel,
          includeCorporate,
          includeCoding,
          includeAntigravity,
          ...(pin.trim() ? { pin: pin.trim() } : {}),
        });
      }
      await onProfilesChanged();
      setFormOpen(false);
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
      await onProfilesChanged();
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to delete profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleCardClick = (p: Profile) => {
    if (p.hasPin) {
      setPinTarget(p);
      setPinAttempt('');
      setPinError(null);
    } else {
      onSelectProfile(p);
    }
  };

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinTarget) return;
    setPinError(null);
    try {
      const ok = await api.verifyPin(pinTarget.id, pinAttempt);
      if (ok) {
        const unlocked = pinTarget;
        setPinTarget(null);
        onSelectProfile(unlocked);
      } else {
        setPinError('Incorrect 4-digit PIN. Try again.');
      }
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Verification failed.');
    }
  };

  return (
    <main className="picker-shell">
      <div className="picker-hero">
        <span className="eyebrow-pill">
          <Sparkles size={14} /> Self-Hosted Family AI Academy
        </span>
        <h1>Who&apos;s learning AI today?</h1>
        <p className="picker-subtitle">
          12 hands-on modules with interactive simulations, adaptive reading depth (ages 11–52), downloadable guides, and mastery quizzes saved privately on your home lab.
        </p>
      </div>

      {profiles.length === 0 ? (
        <section className="empty-profiles-card">
          <h2>Create Your First Family Profile</h2>
          <p>
            Everyone in the house gets their own reading depth, skill tree progress, mastery badges, and optional Corporate / AI Coding tracks.
          </p>
          <div className="btn-group center">
            <button type="button" className="btn btn-primary" onClick={() => openCreateModal('adult')}>
              <Plus size={16} /> Add Adult / Teen Profile
            </button>
            <button type="button" className="btn btn-accent" onClick={() => openCreateModal('kid')}>
              <Plus size={16} /> Add Younger Explorer (Ages 11–14)
            </button>
          </div>
        </section>
      ) : (
        <section className="profiles-grid" aria-label="Family profiles">
          {profiles.map((p) => (
            <div
              key={p.id}
              className="profile-card"
              style={{ '--profile-accent': p.color } as React.CSSProperties}
            >
              <button
                type="button"
                className="profile-card-main"
                onClick={() => handleCardClick(p)}
              >
                <div className="avatar-circle" style={{ backgroundColor: p.color }}>
                  <span role="img" aria-hidden="true">
                    {getAvatarEmoji(p.avatar)}
                  </span>
                </div>
                <div className="profile-card-name">
                  <strong>{p.name}</strong>
                  {p.hasPin && <Lock size={14} className="pin-icon" aria-label="PIN protected" />}
                </div>
                <span className={`depth-pill depth-${p.readingLevel}`}>
                  {LEVEL_META[p.readingLevel].label} Depth
                </span>
                <div className="profile-track-tags">
                  <span>Core (9)</span>
                  {p.includeCorporate && <span>+ Corporate</span>}
                  {p.includeCoding && <span>+ Coding</span>}
                  {p.includeAntigravity && <span>+ Antigravity</span>}
                </div>
              </button>
              <button
                type="button"
                className="profile-edit-btn"
                aria-label={`Edit ${p.name}'s profile`}
                onClick={(e) => openEditModal(p, e)}
              >
                <Edit2 size={14} /> Edit
              </button>
            </div>
          ))}

          <button type="button" className="profile-card add-card" onClick={() => openCreateModal('adult')}>
            <div className="add-circle">
              <Plus size={28} />
            </div>
            <strong>Add Family Member</strong>
            <span className="muted">Custom depth &amp; tracks</span>
          </button>
        </section>
      )}

      {/* Create / Edit Profile Modal */}
      <ModalDialog
        open={formOpen}
        title={editing ? `Edit Profile: ${editing.name}` : 'Add Family Member'}
        onClose={() => setFormOpen(false)}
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
            <span className="control-label">Default Reading Depth (can change anytime in lessons)</span>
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

          <div className="dialog-actions">
            {editing && (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={saving}
                onClick={handleDeleteProfile}
              >
                <Trash2 size={14} /> Delete
              </button>
            )}
            <div className="spacer" />
            <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Profile'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* PIN Unlock Modal */}
      <ModalDialog
        open={Boolean(pinTarget)}
        title={pinTarget ? `Enter PIN for ${pinTarget.name}` : 'Enter PIN'}
        onClose={() => setPinTarget(null)}
      >
        <form className="modal-form" onSubmit={handleVerifyPin}>
          <p className="muted">Enter your 4-digit family profile PIN to continue.</p>
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            className="text-input pin-input large"
            placeholder="••••"
            value={pinAttempt}
            onChange={(e) => setPinAttempt(e.target.value.replace(/\D/g, '').slice(0, 4))}
            autoFocus
            required
          />
          {pinError && <p className="error-banner">{pinError}</p>}
          <div className="dialog-actions">
            <div className="spacer" />
            <button type="button" className="btn btn-ghost" onClick={() => setPinTarget(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={pinAttempt.length !== 4}>
              Unlock Profile
            </button>
          </div>
        </form>
      </ModalDialog>
    </main>
  );
}
