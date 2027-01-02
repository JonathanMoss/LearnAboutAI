import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Profile, ProgressSnapshot } from '@learn-about-ai/shared';
import { api } from '../api/client';
import { useAcademyState } from './useAcademyState';

const PROFILE_FREE: Profile = {
  id: 'p-free',
  name: 'Alex',
  avatar: 'fox',
  color: '#10b981',
  readingLevel: 'standard',
  includeCorporate: true,
  includeCoding: true,
  includeAntigravity: true,
  hasPin: false,
  createdAt: '2026-01-01T00:00:00Z',
};

const PROFILE_PIN: Profile = {
  ...PROFILE_FREE,
  id: 'p-pin',
  name: 'Parent',
  hasPin: true,
};

const SNAP: ProgressSnapshot = {
  completedSections: { m1: ['m1-s1'] },
  modules: {},
  recentAttempts: [],
};

afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
});

describe('useAcademyState', () => {
  it('restores a stored profile when progress fetch succeeds', async () => {
    sessionStorage.setItem('learnai_active_profile_id', PROFILE_FREE.id);
    vi.spyOn(api, 'listProfiles').mockResolvedValue([PROFILE_FREE]);
    vi.spyOn(api, 'getProgress').mockResolvedValue(SNAP);

    const { result } = renderHook(() => useAcademyState());
    await waitFor(() => expect(result.current.loadingProfiles).toBe(false));
    expect(result.current.activeProfile?.id).toBe(PROFILE_FREE.id);
    expect(result.current.progress.completedSections.m1).toEqual(['m1-s1']);
  });

  it('clears stored profile silently when restoration gets unauthorized/fails', async () => {
    sessionStorage.setItem('learnai_active_profile_id', PROFILE_PIN.id);
    vi.spyOn(api, 'listProfiles').mockResolvedValue([PROFILE_PIN]);
    vi.spyOn(api, 'getProgress').mockRejectedValue(new Error('401 Unauthorized'));

    const { result } = renderHook(() => useAcademyState());
    await waitFor(() => expect(result.current.loadingProfiles).toBe(false));
    expect(result.current.activeProfile).toBeNull();
    expect(sessionStorage.getItem('learnai_active_profile_id')).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it('handles profile selection error, PIN logout, depth update, and progress updates', async () => {
    vi.spyOn(api, 'listProfiles').mockResolvedValue([PROFILE_FREE, PROFILE_PIN]);
    vi.spyOn(api, 'getProgress')
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce(SNAP);
    const logoutSpy = vi.spyOn(api, 'logoutPinSession').mockResolvedValue();
    vi.spyOn(api, 'updateProfile')
      .mockResolvedValueOnce({ ...PROFILE_PIN, readingLevel: 'pro' })
      .mockRejectedValueOnce(new Error('Depth failed'));

    const { result } = renderHook(() => useAcademyState());
    await waitFor(() => expect(result.current.loadingProfiles).toBe(false));

    await act(async () => {
      await result.current.selectProfile(PROFILE_FREE);
    });
    expect(result.current.error).toBe('Failed to load progress.');
    act(() => result.current.clearError());
    expect(result.current.error).toBeNull();

    await act(async () => {
      await result.current.selectProfile(PROFILE_PIN);
    });
    await act(async () => {
      await result.current.changeReadingLevel('pro');
    });
    expect(result.current.activeProfile?.readingLevel).toBe('pro');

    await act(async () => {
      await result.current.changeReadingLevel('explorer');
    });
    expect(result.current.error).toBe('Depth failed');

    act(() => {
      result.current.updateSectionProgress('m1', ['m1-s1', 'm1-s2'], null);
      result.current.updateQuizProgress('m1', {
        moduleId: 'm1',
        mastered: true,
        masteredAt: '2026-01-02',
        bestScore: 5,
        totalQuestions: 5,
        attempts: 1,
        pendingReviewSections: [],
        lastMissedQuestionIds: [],
      });
    });
    expect(result.current.progress.completedSections.m1).toEqual(['m1-s1', 'm1-s2']);
    expect(result.current.progress.modules.m1.mastered).toBe(true);

    act(() => result.current.clearActiveProfile());
    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(result.current.activeProfile).toBeNull();
  });

  it('surfaces server reachability error when listProfiles fails', async () => {
    vi.spyOn(api, 'listProfiles').mockRejectedValue(new Error('Server offline'));
    const { result } = renderHook(() => useAcademyState());
    await waitFor(() => expect(result.current.loadingProfiles).toBe(false));
    expect(result.current.error).toBe('Server offline');
  });
});
