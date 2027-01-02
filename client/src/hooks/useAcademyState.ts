import type {
  DueConceptReview,
  ModuleProgressState,
  Profile,
  ProgressSnapshot,
  ReadingLevel,
} from '@learn-about-ai/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client';

const ACTIVE_PROFILE_KEY = 'learnai_active_profile_id';

const EMPTY_PROGRESS: ProgressSnapshot = {
  completedSections: {},
  modules: {},
  recentAttempts: [],
};

function readStoredProfileId(): string | null {
  try {
    return sessionStorage.getItem(ACTIVE_PROFILE_KEY);
  } catch {
    return null;
  }
}

function writeStoredProfileId(id: string | null): void {
  try {
    if (id) sessionStorage.setItem(ACTIVE_PROFILE_KEY, id);
    else sessionStorage.removeItem(ACTIVE_PROFILE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function useAcademyState() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [activeProfile, setActiveProfile] = useState<Profile | null>(null);
  const [progress, setProgress] = useState<ProgressSnapshot>(EMPTY_PROGRESS);
  const [error, setError] = useState<string | null>(null);
  const progressSeqRef = useRef(0);
  const restoredOnceRef = useRef(false);

  const loadProgress = useCallback(async (profileId: string): Promise<boolean> => {
    const seq = ++progressSeqRef.current;
    try {
      const snap = await api.getProgress(profileId);
      if (seq === progressSeqRef.current) {
        setProgress(snap);
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  const loadProfiles = useCallback(async () => {
    try {
      const list = await api.listProfiles();
      setProfiles(list);
      setActiveProfile((prev) => (prev ? (list.find((p) => p.id === prev.id) ?? null) : null));

      if (!restoredOnceRef.current) {
        restoredOnceRef.current = true;
        const storedId = readStoredProfileId();
        const candidate = storedId ? list.find((p) => p.id === storedId) : undefined;
        if (candidate) {
          const ok = await loadProgress(candidate.id);
          if (ok) {
            setActiveProfile(candidate);
          } else {
            writeStoredProfileId(null);
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach LearnAboutAI server.');
    } finally {
      setLoadingProfiles(false);
    }
  }, [loadProgress]);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  const selectProfile = useCallback(
    async (profile: Profile) => {
      setActiveProfile(profile);
      writeStoredProfileId(profile.id);
      const ok = await loadProgress(profile.id);
      if (!ok) {
        setError('Failed to load progress.');
      }
    },
    [loadProgress]
  );

  const clearActiveProfile = useCallback(() => {
    if (activeProfile?.hasPin) {
      void api.logoutPinSession().catch(() => {});
    }
    writeStoredProfileId(null);
    setActiveProfile(null);
    setProgress(EMPTY_PROGRESS);
  }, [activeProfile]);

  const changeReadingLevel = useCallback(
    async (level: ReadingLevel) => {
      if (!activeProfile) return;
      try {
        const updated = await api.updateProfile(activeProfile.id, { readingLevel: level });
        setActiveProfile(updated);
        setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to update reading depth.');
      }
    },
    [activeProfile]
  );

  const updateSectionProgress = useCallback(
    (
      moduleId: string,
      completedSections: string[],
      moduleState: ModuleProgressState | null,
      dueReviews?: DueConceptReview[]
    ) => {
      setProgress((prev) => ({
        ...prev,
        completedSections: { ...prev.completedSections, [moduleId]: completedSections },
        modules: moduleState ? { ...prev.modules, [moduleId]: moduleState } : prev.modules,
        ...(dueReviews ? { dueReviews } : {}),
      }));
    },
    []
  );

  const updateQuizProgress = useCallback((moduleId: string, nextState: ModuleProgressState) => {
    setProgress((prev) => ({
      ...prev,
      modules: { ...prev.modules, [moduleId]: nextState },
    }));
  }, []);

  const updateDueReviews = useCallback((dueReviews: DueConceptReview[]) => {
    setProgress((prev) => ({ ...prev, dueReviews }));
  }, []);

  const replaceProgress = useCallback((snapshot: ProgressSnapshot) => {
    setProgress(snapshot);
  }, []);

  return {
    profiles,
    loadingProfiles,
    activeProfile,
    progress,
    error,
    clearError: () => setError(null),
    loadProfiles,
    selectProfile,
    clearActiveProfile,
    changeReadingLevel,
    updateSectionProgress,
    updateQuizProgress,
    updateDueReviews,
    replaceProgress,
  };
}
