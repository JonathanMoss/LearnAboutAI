import { getAvatarEmoji } from '@learn-about-ai/shared';
import type { Profile } from '@learn-about-ai/shared';
import { Edit2, Lock, Plus, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { PinUnlockModal } from './PinUnlockModal';
import { LEVEL_META, ProfileFormModal } from './ProfileFormModal';

interface ProfilePickerProps {
  profiles: Profile[];
  onSelectProfile: (profile: Profile) => void;
  onProfilesChanged: () => Promise<void>;
}

export function ProfilePicker({
  profiles,
  onSelectProfile,
  onProfilesChanged,
}: ProfilePickerProps) {
  const [formState, setFormState] = useState<{
    open: boolean;
    editing: Profile | null;
    preset: 'kid' | 'adult';
    nonce: number;
  }>({ open: false, editing: null, preset: 'adult', nonce: 0 });
  const [pinAction, setPinAction] = useState<{ profile: Profile; mode: 'select' | 'edit' } | null>(
    null
  );

  const openCreateModal = (preset: 'kid' | 'adult' = 'adult') => {
    setFormState((prev) => ({ open: true, editing: null, preset, nonce: prev.nonce + 1 }));
  };

  const openEditModal = (p: Profile, e: React.MouseEvent) => {
    e.stopPropagation();
    if (p.hasPin) {
      setPinAction({ profile: p, mode: 'edit' });
      return;
    }
    setFormState((prev) => ({ open: true, editing: p, preset: 'adult', nonce: prev.nonce + 1 }));
  };

  const handleCardClick = (p: Profile) => {
    if (p.hasPin) {
      setPinAction({ profile: p, mode: 'select' });
    } else {
      onSelectProfile(p);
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
          12 hands-on modules with interactive simulations, adaptive reading depth (ages 11–52),
          downloadable guides, and mastery quizzes saved privately on your home lab.
        </p>
      </div>

      {profiles.length === 0 ? (
        <section className="empty-profiles-card">
          <h2>Create Your First Family Profile</h2>
          <p>
            Everyone in the house gets their own reading depth, skill tree progress, mastery badges,
            and optional Corporate / AI Coding tracks.
          </p>
          <div className="btn-group center">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => openCreateModal('adult')}
            >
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

          <button
            type="button"
            className="profile-card add-card"
            onClick={() => openCreateModal('adult')}
          >
            <div className="add-circle">
              <Plus size={28} />
            </div>
            <strong>Add Family Member</strong>
            <span className="muted">Custom depth &amp; tracks</span>
          </button>
        </section>
      )}

      <ProfileFormModal
        key={formState.nonce}
        open={formState.open}
        editing={formState.editing}
        preset={formState.preset}
        onClose={() => setFormState((prev) => ({ ...prev, open: false }))}
        onSaved={onProfilesChanged}
      />

      <PinUnlockModal
        key={pinAction ? `${pinAction.profile.id}:${pinAction.mode}` : 'closed'}
        target={pinAction?.profile ?? null}
        onClose={() => setPinAction(null)}
        onUnlocked={(unlocked) => {
          const mode = pinAction?.mode ?? 'select';
          setPinAction(null);
          if (mode === 'edit') {
            setFormState((prev) => ({
              open: true,
              editing: unlocked,
              preset: 'adult',
              nonce: prev.nonce + 1,
            }));
          } else {
            onSelectProfile(unlocked);
          }
        }}
      />
    </main>
  );
}
