import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Monitor, Moon, Sun, Users } from 'lucide-react';
import { api } from './api/client';
import { getAvatarEmoji, MODULE_MAP } from './data/curriculum';
import type { ModuleProgressState, Profile, ProgressSnapshot, ReadingLevel } from './types/curriculum';
import { ProfilePicker } from './components/ProfilePicker';
import { SkillTree } from './components/SkillTree';
import { ModuleView } from './components/ModuleView';
import { ResourcesHub } from './components/ResourcesHub';

type ColorSchemePref = 'system' | 'light' | 'dark';

function readInitialScheme(): ColorSchemePref {
  try {
    const val = localStorage.getItem('color-scheme');
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // ignore storage errors
  }
  return 'system';
}

function applyColorScheme(pref: ColorSchemePref) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const metaVal = pref === 'system' ? 'light dark' : pref;
  if (meta) meta.setAttribute('content', metaVal);
  try {
    if (pref === 'system') localStorage.removeItem('color-scheme');
    else localStorage.setItem('color-scheme', pref);
  } catch {
    // ignore storage errors
  }
}

export function App() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [activeProfile, setActiveProfile] = useState<Profile | null>(null);
  const [progress, setProgress] = useState<ProgressSnapshot>({
    completedSections: {},
    modules: {},
    recentAttempts: [],
  });
  const [activeModuleId, setActiveModuleId] = useState<string | null>(null);
  const [showResources, setShowResources] = useState(false);
  const [schemePref, setSchemePref] = useState<ColorSchemePref>(() => readInitialScheme());
  const [error, setError] = useState<string | null>(null);
  const progressSeqRef = useRef(0);

  const loadProfiles = useCallback(async () => {
    try {
      const list = await api.listProfiles();
      setProfiles(list);
      setActiveProfile((prev) => (prev ? list.find((p) => p.id === prev.id) ?? null : null));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach LearnAboutAI server.');
    } finally {
      setLoadingProfiles(false);
    }
  }, []);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme') {
        const next = readInitialScheme();
        setSchemePref(next);
        applyColorScheme(next);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const loadProgress = useCallback(async (profileId: string) => {
    const seq = ++progressSeqRef.current;
    try {
      const snap = await api.getProgress(profileId);
      if (seq === progressSeqRef.current) {
        setProgress(snap);
      }
    } catch (err) {
      if (seq === progressSeqRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to load progress.');
      }
    }
  }, []);

  const handleSelectProfile = async (profile: Profile) => {
    setActiveProfile(profile);
    setActiveModuleId(null);
    setShowResources(false);
    await loadProgress(profile.id);
  };

  const handleChangeReadingLevel = async (level: ReadingLevel) => {
    if (!activeProfile) return;
    try {
      const updated = await api.updateProfile(activeProfile.id, { readingLevel: level });
      setActiveProfile(updated);
      setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update reading depth.');
    }
  };

  const handleProgressUpdated = (
    moduleId: string,
    completedSections: string[],
    moduleState: ModuleProgressState | null
  ) => {
    setProgress((prev) => ({
      ...prev,
      completedSections: {
        ...prev.completedSections,
        [moduleId]: completedSections,
      },
      modules: moduleState
        ? { ...prev.modules, [moduleId]: moduleState }
        : prev.modules,
    }));
  };

  const handleQuizUpdated = (moduleId: string, nextState: ModuleProgressState) => {
    setProgress((prev) => ({
      ...prev,
      modules: { ...prev.modules, [moduleId]: nextState },
    }));
  };

  const cycleScheme = (next: ColorSchemePref) => {
    setSchemePref(next);
    applyColorScheme(next);
  };

  const activeModule = activeModuleId ? MODULE_MAP[activeModuleId] : null;

  return (
    <div className="app-root">
      <header className="app-navbar">
        <button
          type="button"
          className="brand-btn"
          onClick={() => {
            setActiveModuleId(null);
            setShowResources(false);
          }}
        >
          <span className="brand-logo" aria-hidden="true">🧠</span>
          <span className="brand-text">
            <strong>LearnAboutAI</strong>
            <small>Family AI Academy</small>
          </span>
        </button>

        <div className="navbar-right">
          <button
            type="button"
            className={`btn btn-ghost btn-sm ${showResources ? 'nav-active' : ''}`}
            onClick={() => {
              setShowResources((v) => !v);
              setActiveModuleId(null);
            }}
          >
            <Download size={14} /> Resources
          </button>

          <div className="theme-control" role="group" aria-label="Color theme">
            <button
              type="button"
              className={`theme-btn ${schemePref === 'system' ? 'active' : ''}`}
              onClick={() => cycleScheme('system')}
              title="Follow system theme"
              aria-label="System theme"
            >
              <Monitor size={14} />
            </button>
            <button
              type="button"
              className={`theme-btn ${schemePref === 'light' ? 'active' : ''}`}
              onClick={() => cycleScheme('light')}
              title="Light theme"
              aria-label="Light theme"
            >
              <Sun size={14} />
            </button>
            <button
              type="button"
              className={`theme-btn ${schemePref === 'dark' ? 'active' : ''}`}
              onClick={() => cycleScheme('dark')}
              title="Dark theme"
              aria-label="Dark theme"
            >
              <Moon size={14} />
            </button>
          </div>

          {activeProfile && (
            <button
              type="button"
              className="profile-pill-btn"
              onClick={() => {
                if (activeProfile.hasPin) {
                  void api.logoutPinSession().catch(() => {});
                }
                setActiveProfile(null);
                setActiveModuleId(null);
              }}
            >
              <span className="mini-avatar" style={{ backgroundColor: activeProfile.color }}>
                {getAvatarEmoji(activeProfile.avatar)}
              </span>
              <span>{activeProfile.name}</span>
              <Users size={14} />
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="global-error">
          <span>{error}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setError(null)}>
            Dismiss
          </button>
        </div>
      )}

      {loadingProfiles ? (
        <div className="loading-screen">Loading Family AI Academy...</div>
      ) : showResources ? (
        <ResourcesHub
          profile={activeProfile}
          progress={progress}
          onBack={() => setShowResources(false)}
        />
      ) : !activeProfile ? (
        <ProfilePicker
          profiles={profiles}
          onSelectProfile={handleSelectProfile}
          onProfilesChanged={loadProfiles}
        />
      ) : activeModule ? (
        <ModuleView
          profile={activeProfile}
          module={activeModule}
          completedSectionIds={progress.completedSections[activeModule.id] ?? []}
          moduleState={progress.modules[activeModule.id]}
          onBack={() => setActiveModuleId(null)}
          onChangeReadingLevel={handleChangeReadingLevel}
          onProgressUpdated={handleProgressUpdated}
          onQuizUpdated={handleQuizUpdated}
        />
      ) : (
        <SkillTree
          profile={activeProfile}
          progress={progress}
          onOpenModule={(id) => {
            setActiveModuleId(id);
            setShowResources(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenResources={() => {
            setShowResources(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onChangeReadingLevel={handleChangeReadingLevel}
        />
      )}
    </div>
  );
}
