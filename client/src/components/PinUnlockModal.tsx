import { useState } from 'react';
import { api } from '../api/client';
import type { Profile } from '@learn-about-ai/shared';
import { ModalDialog } from './ModalDialog';

interface PinUnlockModalProps {
  target: Profile | null;
  onClose: () => void;
  onUnlocked: (profile: Profile) => void;
}

export function PinUnlockModal({ target, onClose, onUnlocked }: PinUnlockModalProps) {
  const [pinAttempt, setPinAttempt] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    setPinError(null);
    try {
      const ok = await api.verifyPin(target.id, pinAttempt);
      if (ok) {
        onUnlocked(target);
      } else {
        setPinError('Incorrect 4-digit PIN. Try again.');
      }
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Verification failed.');
    }
  };

  return (
    <ModalDialog
      open={Boolean(target)}
      title={target ? `Enter PIN for ${target.name}` : 'Enter PIN'}
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={handleVerifyPin}>
        <p className="muted">Enter your 4-digit family profile PIN to continue.</p>
        <input
          type="password"
          inputMode="numeric"
          maxLength={4}
          aria-label="Enter 4-digit profile PIN"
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
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={pinAttempt.length !== 4}>
            Unlock Profile
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
