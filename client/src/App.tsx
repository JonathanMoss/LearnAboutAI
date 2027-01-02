import { MODULE_MAP } from '@learn-about-ai/shared';
import { api } from './api/client';
import { AppNavbar } from './components/AppNavbar';
import { FamilyDashboard } from './components/FamilyDashboard';
import { ModuleView } from './components/ModuleView';
import { ProfilePicker } from './components/ProfilePicker';
import { ResourcesHub } from './components/ResourcesHub';
import { SkillTree } from './components/SkillTree';
import { useAcademyState } from './hooks/useAcademyState';
import { useColorScheme } from './hooks/useColorScheme';
import { useHashRoute } from './hooks/useHashRoute';
import { useOnlineStatus } from './hooks/useOnlineStatus';

export function App() {
  const academy = useAcademyState();
  const { schemePref, setScheme } = useColorScheme();
  const { route, navigate } = useHashRoute();
  const isOnline = useOnlineStatus();

  const { activeProfile, progress } = academy;
  const activeModule = route.view === 'module' ? (MODULE_MAP[route.moduleId] ?? null) : null;

  const handleCompleteReview = async (moduleId: string, sectionId: string) => {
    if (!activeProfile) return;
    try {
      const res = await api.completeConceptReview(activeProfile.id, moduleId, sectionId);
      academy.updateDueReviews(res.dueReviews);
    } catch {
      // Non-fatal: keep current review list until next sync
    }
  };

  const renderMain = () => {
    if (academy.loadingProfiles) {
      return <div className="loading-screen">Loading Family AI Academy...</div>;
    }
    if (route.view === 'family') {
      return (
        <FamilyDashboard
          activeProfile={activeProfile}
          onBack={() => navigate({ view: activeProfile ? 'tree' : 'profiles' })}
          onJumpToSection={(moduleId, sectionId) =>
            navigate({ view: 'module', moduleId, pane: { type: 'section', sectionId } })
          }
        />
      );
    }
    if (route.view === 'resources') {
      return (
        <ResourcesHub
          profile={activeProfile}
          progress={progress}
          onBack={() => navigate({ view: activeProfile ? 'tree' : 'profiles' })}
          onProgressImported={academy.replaceProgress}
        />
      );
    }
    if (!activeProfile) {
      return (
        <ProfilePicker
          profiles={academy.profiles}
          onSelectProfile={async (profile) => {
            await academy.selectProfile(profile);
            navigate({ view: 'tree' });
          }}
          onProfilesChanged={academy.loadProfiles}
        />
      );
    }
    if (activeModule && route.view === 'module') {
      return (
        <ModuleView
          profile={activeProfile}
          module={activeModule}
          routePane={route.pane}
          completedSectionIds={progress.completedSections[activeModule.id] ?? []}
          moduleState={progress.modules[activeModule.id]}
          onSelectPane={(pane) => navigate({ view: 'module', moduleId: activeModule.id, pane })}
          onBack={() => navigate({ view: 'tree' })}
          onChangeReadingLevel={academy.changeReadingLevel}
          onProgressUpdated={academy.updateSectionProgress}
          onQuizUpdated={academy.updateQuizProgress}
        />
      );
    }
    return (
      <SkillTree
        profile={activeProfile}
        progress={progress}
        onOpenModule={(id) => {
          navigate({ view: 'module', moduleId: id, pane: { type: 'default' } });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenSection={(moduleId, sectionId) => {
          navigate({ view: 'module', moduleId, pane: { type: 'section', sectionId } });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onCompleteReview={(moduleId, sectionId) => {
          void handleCompleteReview(moduleId, sectionId);
        }}
        onOpenResources={() => {
          navigate({ view: 'resources' });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onChangeReadingLevel={academy.changeReadingLevel}
      />
    );
  };

  return (
    <div className="app-root">
      <AppNavbar
        activeProfile={activeProfile}
        showFamily={route.view === 'family'}
        showResources={route.view === 'resources'}
        schemePref={schemePref}
        onBrandClick={() => navigate({ view: activeProfile ? 'tree' : 'profiles' })}
        onFamilyClick={() =>
          navigate({
            view: route.view === 'family' ? (activeProfile ? 'tree' : 'profiles') : 'family',
          })
        }
        onResourcesClick={() =>
          navigate({
            view: route.view === 'resources' ? (activeProfile ? 'tree' : 'profiles') : 'resources',
          })
        }
        onSchemeChange={setScheme}
        onSwitchProfile={() => {
          academy.clearActiveProfile();
          navigate({ view: 'profiles' });
        }}
      />

      {!isOnline && (
        <div className="offline-banner" role="status">
          You are offline — cached lessons are readable, and progress saves will resume once
          reconnected to your home lab.
        </div>
      )}

      {academy.error && (
        <div className="global-error">
          <span>{academy.error}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={academy.clearError}>
            Dismiss
          </button>
        </div>
      )}

      {renderMain()}
    </div>
  );
}
