import { type Profile, getAvatarEmoji } from '@learn-about-ai/shared';
import { BarChart3, Download, Monitor, Moon, Sun, Users } from 'lucide-react';
import type { ColorSchemePref } from '../hooks/useColorScheme';

interface AppNavbarProps {
  activeProfile: Profile | null;
  showResources: boolean;
  showFamily: boolean;
  schemePref: ColorSchemePref;
  onBrandClick: () => void;
  onFamilyClick: () => void;
  onResourcesClick: () => void;
  onSchemeChange: (next: ColorSchemePref) => void;
  onSwitchProfile: () => void;
}

export function AppNavbar({
  activeProfile,
  showResources,
  showFamily,
  schemePref,
  onBrandClick,
  onFamilyClick,
  onResourcesClick,
  onSchemeChange,
  onSwitchProfile,
}: AppNavbarProps) {
  return (
    <header className="app-navbar">
      <button type="button" className="brand-btn" onClick={onBrandClick}>
        <span className="brand-logo" aria-hidden="true">
          🧠
        </span>
        <span className="brand-text">
          <strong>LearnAboutAI</strong>
          <small>Family AI Academy</small>
        </span>
      </button>

      <div className="navbar-right">
        <button
          type="button"
          className={`btn btn-ghost btn-sm ${showFamily ? 'nav-active' : ''}`}
          onClick={onFamilyClick}
        >
          <BarChart3 size={14} /> Family
        </button>

        <button
          type="button"
          className={`btn btn-ghost btn-sm ${showResources ? 'nav-active' : ''}`}
          onClick={onResourcesClick}
        >
          <Download size={14} /> Resources
        </button>

        <div className="theme-control" role="group" aria-label="Color theme">
          <button
            type="button"
            className={`theme-btn ${schemePref === 'system' ? 'active' : ''}`}
            onClick={() => onSchemeChange('system')}
            title="Follow system theme"
            aria-label="System theme"
          >
            <Monitor size={14} />
          </button>
          <button
            type="button"
            className={`theme-btn ${schemePref === 'light' ? 'active' : ''}`}
            onClick={() => onSchemeChange('light')}
            title="Light theme"
            aria-label="Light theme"
          >
            <Sun size={14} />
          </button>
          <button
            type="button"
            className={`theme-btn ${schemePref === 'dark' ? 'active' : ''}`}
            onClick={() => onSchemeChange('dark')}
            title="Dark theme"
            aria-label="Dark theme"
          >
            <Moon size={14} />
          </button>
        </div>

        {activeProfile && (
          <button type="button" className="profile-pill-btn" onClick={onSwitchProfile}>
            <span className="mini-avatar" style={{ backgroundColor: activeProfile.color }}>
              {getAvatarEmoji(activeProfile.avatar)}
            </span>
            <span>{activeProfile.name}</span>
            <Users size={14} />
          </button>
        )}
      </div>
    </header>
  );
}
