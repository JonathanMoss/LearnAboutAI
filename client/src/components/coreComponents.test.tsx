import {
  CURRICULUM_MODULES,
  type ModuleProgressState,
  type Profile,
  type ProgressSnapshot,
  getActiveQuizQuestions,
  stripRichInlineSyntax,
} from '@learn-about-ai/shared';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { api } from '../api/client';
import { FamilyDashboard } from './FamilyDashboard';
import { ModalDialog } from './ModalDialog';
import { ModuleView } from './ModuleView';
import { ProfilePicker } from './ProfilePicker';
import { QuizPanel } from './QuizPanel';
import { ResourcesHub } from './ResourcesHub';
import { RichBlocks, RichInline } from './RichText';
import { SkillTree } from './SkillTree';
import { SpacedReviewBanner } from './SpacedReviewBanner';

const SAMPLE_PROFILE: Profile = {
  id: 'prof-1',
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

const PIN_PROFILE: Profile = {
  ...SAMPLE_PROFILE,
  id: 'prof-2',
  name: 'Parent',
  hasPin: true,
};

const EMPTY_PROGRESS: ProgressSnapshot = {
  completedSections: {},
  modules: {},
  recentAttempts: [],
};

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  window.location.hash = '';
});

describe('RichText & ModalDialog', () => {
  it('renders inline and block markdown safely without raw tags', () => {
    const { container } = render(
      <div>
        <RichInline text="Try **`npm test`** and *safe* code" />
        <RichBlocks
          text={[
            'Intro line 1\nIntro line 2',
            '- Bullet one\n  - Sub bullet',
            '1. First step\n2. Second step',
          ].join('\n\n')}
        />
      </div>
    );
    expect(container.querySelector('strong code')?.textContent).toBe('npm test');
    expect(container.querySelector('em')?.textContent).toBe('safe');
    expect(container.querySelectorAll('ul li')).toHaveLength(2);
    expect(container.querySelector('li.sub-item')).toBeInTheDocument();
    expect(container.querySelectorAll('ol li')).toHaveLength(2);
  });

  it('opens and closes ModalDialog via close button and outside backdrop click', async () => {
    const onClose = vi.fn();
    const { container } = render(
      <ModalDialog open={true} title="Test Modal" onClose={onClose}>
        <p>Modal content</p>
      </ModalDialog>
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Test Modal' })).toBeInTheDocument();

    const dialog = container.querySelector('dialog')!;
    dialog.getBoundingClientRect = () =>
      ({
        left: 100,
        right: 300,
        top: 100,
        bottom: 300,
        width: 200,
        height: 200,
        x: 100,
        y: 100,
        toJSON: () => ({}),
      }) as DOMRect;
    fireEvent.pointerDown(dialog, { clientX: 10, clientY: 10 });
    fireEvent.pointerUp(dialog, { clientX: 10, clientY: 10 });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('ProfilePicker', () => {
  it('creates, edits, validates PIN, unlocks PIN profile, and confirms delete', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onChanged = vi.fn(async () => {});
    vi.spyOn(api, 'createProfile').mockResolvedValue(SAMPLE_PROFILE);
    vi.spyOn(api, 'updateProfile').mockResolvedValue(SAMPLE_PROFILE);
    vi.spyOn(api, 'deleteProfile').mockResolvedValue();
    vi.spyOn(api, 'verifyPin')
      .mockResolvedValueOnce(false)
      .mockRejectedValueOnce(new Error('Rate limited'))
      .mockResolvedValueOnce(true);

    const { rerender } = render(
      <ProfilePicker profiles={[]} onSelectProfile={onSelect} onProfilesChanged={onChanged} />
    );
    await user.click(screen.getByRole('button', { name: /Add Younger Explorer/i }));
    await user.type(screen.getByLabelText('Display Name'), 'Alex');
    await user.click(screen.getByTitle('Bot'));
    await user.click(screen.getByLabelText('Accent color #f59e0b'));
    await user.click(screen.getByRole('button', { name: /Technical, architectural/i }));
    await user.click(screen.getByRole('button', { name: 'Create Profile' }));
    await waitFor(() => expect(api.createProfile).toHaveBeenCalled());

    rerender(
      <ProfilePicker
        profiles={[SAMPLE_PROFILE, PIN_PROFILE]}
        onSelectProfile={onSelect}
        onProfilesChanged={onChanged}
      />
    );

    // PIN unlock: wrong -> API error -> valid
    await user.click(screen.getByRole('button', { name: /^Parent/i }));
    const pinInput = screen.getByLabelText('Enter 4-digit profile PIN');
    await user.type(pinInput, '0000');
    await user.click(screen.getByRole('button', { name: 'Unlock Profile' }));
    expect(await screen.findByText(/Incorrect 4-digit PIN/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Unlock Profile' }));
    expect(await screen.findByText(/Rate limited/i)).toBeInTheDocument();

    await user.clear(pinInput);
    await user.type(pinInput, '1234');
    await user.click(screen.getByRole('button', { name: 'Unlock Profile' }));
    await waitFor(() => expect(onSelect).toHaveBeenCalledWith(PIN_PROFILE));

    // Edit PIN-protected profile: must prompt PIN unlock before opening edit form
    vi.spyOn(api, 'verifyPin').mockResolvedValueOnce(true);
    await user.click(screen.getByLabelText(`Edit ${PIN_PROFILE.name}'s profile`));
    expect(screen.getByRole('heading', { name: /Enter PIN for Parent/i })).toBeInTheDocument();
    const editPinInput = screen.getByLabelText('Enter 4-digit profile PIN');
    await user.type(editPinInput, '1234');
    await user.click(screen.getByRole('button', { name: 'Unlock Profile' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Save Changes' })).toBeInTheDocument()
    );
    const checkboxes = screen.getAllByRole('checkbox');
    for (const cb of checkboxes) {
      await user.click(cb);
    }
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => expect(api.updateProfile).toHaveBeenCalled());

    // Edit & 2-step delete confirmation
    await user.click(screen.getByLabelText(`Edit ${SAMPLE_PROFILE.name}'s profile`));
    await user.click(screen.getByRole('button', { name: /^Delete$/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Delete Alex's profile/i);
    await user.click(screen.getByRole('button', { name: 'Keep Profile' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Delete$/i }));
    await user.click(screen.getByRole('button', { name: 'Confirm Delete' }));
    await waitFor(() => expect(api.deleteProfile).toHaveBeenCalledWith('prof-1'));
  });
});

describe('ModuleView, QuizPanel, SkillTree & ResourcesHub', () => {
  it('progresses through ModuleView sections, handles remediation reviews, errors, and module switch', async () => {
    const user = userEvent.setup();
    const mod = CURRICULUM_MODULES[0];
    const onProgress = vi.fn();
    const onDepth = vi.fn();
    vi.spyOn(api, 'completeSection')
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce({
        moduleId: mod.id,
        completedSections: [mod.sections[0].id],
        moduleState: {
          moduleId: mod.id,
          mastered: false,
          masteredAt: null,
          bestScore: 3,
          totalQuestions: 5,
          attempts: 1,
          pendingReviewSections: [mod.sections[1].id],
          lastMissedQuestionIds: [],
        },
      })
      .mockResolvedValue({
        moduleId: mod.id,
        completedSections: [mod.sections[0].id, mod.sections[1].id],
        moduleState: {
          moduleId: mod.id,
          mastered: false,
          masteredAt: null,
          bestScore: 3,
          totalQuestions: 5,
          attempts: 1,
          pendingReviewSections: [],
          lastMissedQuestionIds: [],
        },
      });

    const pendingState: ModuleProgressState = {
      moduleId: mod.id,
      mastered: false,
      masteredAt: null,
      bestScore: 3,
      totalQuestions: 5,
      attempts: 1,
      pendingReviewSections: [mod.sections[0].id, mod.sections[1].id],
      lastMissedQuestionIds: [],
    };

    const { rerender } = render(
      <ModuleView
        profile={SAMPLE_PROFILE}
        module={mod}
        completedSectionIds={[]}
        moduleState={pendingState}
        onBack={vi.fn()}
        onChangeReadingLevel={onDepth}
        onProgressUpdated={onProgress}
        onQuizUpdated={vi.fn()}
      />
    );

    // Remediation error -> retry -> advances to next pending section
    await user.click(screen.getByRole('button', { name: /Confirm Section Reviewed/i }));
    expect(await screen.findByText('Network down')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Confirm Section Reviewed/i }));
    await waitFor(() => expect(onProgress).toHaveBeenCalledTimes(1));

    // Confirm second pending review -> jumps straight to Quiz
    await user.click(screen.getByRole('button', { name: /Confirm Section Reviewed/i }));
    await waitFor(() => expect(onProgress).toHaveBeenCalledTimes(2));

    // [BDD: Switching reading depth updates walkthrough content live]
    await user.click(screen.getByRole('button', { name: 'Pro' }));
    expect(onDepth).toHaveBeenCalledWith('pro');
    await user.click(screen.getByRole('button', { name: /Print \/ PDF/i }));
    await user.click(screen.getByRole('button', { name: /Study Guide/i }));
    await user.click(screen.getByRole('button', { name: /Interactive Lab/i }));
    expect(screen.getByText(mod.labTitle)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Ready for Mastery Quiz/i }));

    // Switch module prop -> resets pane to new module's first section
    rerender(
      <ModuleView
        profile={SAMPLE_PROFILE}
        module={CURRICULUM_MODULES[1]}
        completedSectionIds={[]}
        moduleState={undefined}
        onBack={vi.fn()}
        onChangeReadingLevel={onDepth}
        onProgressUpdated={onProgress}
        onQuizUpdated={vi.fn()}
      />
    );
    expect(screen.getByText(CURRICULUM_MODULES[1].title)).toBeInTheDocument();
  });

  it('handles quiz failure, remediation jump, API error, retry lock, passing, and practice reset', async () => {
    const user = userEvent.setup();
    const mod = CURRICULUM_MODULES[0];
    const onJump = vi.fn();
    const onQuizUpdated = vi.fn();
    const onBackToTree = vi.fn();

    const failedState: ModuleProgressState = {
      moduleId: mod.id,
      mastered: false,
      masteredAt: null,
      bestScore: 0,
      totalQuestions: mod.quiz.length,
      attempts: 1,
      pendingReviewSections: [mod.sections[0].id],
      lastMissedQuestionIds: [mod.quiz[0].id],
    };

    vi.spyOn(api, 'submitQuiz')
      .mockRejectedValueOnce(new Error('Submit failed'))
      .mockResolvedValueOnce({
        passed: false,
        score: 0,
        total: mod.quiz.length,
        variant: 'primary',
        details: mod.quiz.map((q) => ({
          questionId: q.id,
          sectionId: q.sectionId,
          sectionTitle: mod.sections.find((s) => s.id === q.sectionId)?.title ?? 'Section',
          prompt: q.prompt,
          selectedIndex: (q.correctIndex + 1) % 4,
          correctIndex: q.correctIndex,
          correct: false,
          explanation: q.explanation,
        })),
        moduleState: failedState,
      });

    const { rerender } = render(
      <QuizPanel
        profileId="prof-1"
        module={mod}
        moduleState={undefined}
        onJumpToSection={onJump}
        onQuizUpdated={onQuizUpdated}
        onBackToTree={onBackToTree}
      />
    );

    // Pick wrong answer on every question by matching rendered label text (options are shuffled)
    for (const q of mod.quiz) {
      const correctText = stripRichInlineSyntax(q.options[q.correctIndex]).trim();
      const radios = Array.from(
        document.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${q.id}"]`)
      );
      const wrongRadio = radios.find(
        (radio) => radio.parentElement?.textContent?.trim() !== correctText
      )!;
      fireEvent.click(wrongRadio);
    }

    // First submit fails with API error
    await user.click(screen.getByRole('button', { name: /Submit Mastery Quiz/i }));
    expect(await screen.findByText('Submit failed')).toBeInTheDocument();

    // Second submit grades failing attempt and shows remediation jump buttons
    await user.click(screen.getByRole('button', { name: /Submit Mastery Quiz/i }));
    expect(await screen.findByText(/Let's Review Missed Concepts!/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Start Reviewing Flagged Material/i }));
    expect(onJump).toHaveBeenCalled();

    // Locked screen
    rerender(
      <QuizPanel
        profileId="prof-1"
        module={CURRICULUM_MODULES[1]}
        moduleState={{
          ...failedState,
          moduleId: CURRICULUM_MODULES[1].id,
          pendingReviewSections: [CURRICULUM_MODULES[1].sections[0].id],
        }}
        onJumpToSection={onJump}
        onQuizUpdated={onQuizUpdated}
        onBackToTree={onBackToTree}
      />
    );
    expect(screen.getByText(/Review Required Before Retrying Quiz/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Review Section/i }));

    // Unlocked retry quiz -> pass all -> Practice Again & Back to Skill Tree
    const unlockedState: ModuleProgressState = { ...failedState, pendingReviewSections: [] };
    const passedState: ModuleProgressState = {
      ...unlockedState,
      mastered: true,
      bestScore: mod.quiz.length,
      attempts: 2,
    };
    const retryQuestions = getActiveQuizQuestions(mod, 'retry');
    vi.spyOn(api, 'submitQuiz').mockResolvedValue({
      passed: true,
      score: mod.quiz.length,
      total: mod.quiz.length,
      variant: 'retry',
      details: retryQuestions.map((q) => ({
        questionId: q.id,
        sectionId: q.sectionId,
        sectionTitle: mod.sections.find((s) => s.id === q.sectionId)?.title ?? 'Section',
        prompt: q.prompt,
        selectedIndex: q.correctIndex,
        correctIndex: q.correctIndex,
        correct: true,
        explanation: q.explanation,
      })),
      moduleState: passedState,
    });

    rerender(
      <QuizPanel
        profileId="prof-1"
        module={mod}
        moduleState={unlockedState}
        onJumpToSection={onJump}
        onQuizUpdated={onQuizUpdated}
        onBackToTree={onBackToTree}
      />
    );

    expect(screen.getByText(/Fresh Variant Questions/i)).toBeInTheDocument();
    for (const q of mod.quiz) {
      const variant = q.retryVariant ?? q;
      const correctText = stripRichInlineSyntax(variant.options[variant.correctIndex]).trim();
      const radios = Array.from(
        document.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${q.id}"]`)
      );
      const correctRadio = radios.find(
        (radio) => radio.parentElement?.textContent?.trim() === correctText
      )!;
      fireEvent.click(correctRadio);
    }
    await user.click(screen.getByRole('button', { name: /Submit Mastery Quiz/i }));
    expect(await screen.findByText(/Mastery Unlocked!/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Back to Skill Tree/i }));
    expect(onBackToTree).toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /Practice Again/i }));
    expect(screen.getByRole('button', { name: /Submit Mastery Quiz/i })).toBeInTheDocument();
  });

  it('renders SkillTree states and ResourcesHub downloads', async () => {
    const user = userEvent.setup();
    const onOpenMod = vi.fn();
    const onOpenRes = vi.fn();
    const onDepth = vi.fn();

    const richProgress: ProgressSnapshot = {
      completedSections: { m2: ['m2-s1'] },
      modules: {
        m1: {
          moduleId: 'm1',
          mastered: true,
          masteredAt: '2026-01-01',
          bestScore: 5,
          totalQuestions: 5,
          attempts: 1,
          pendingReviewSections: [],
          lastMissedQuestionIds: [],
        },
        m3: {
          moduleId: 'm3',
          mastered: false,
          masteredAt: null,
          bestScore: 3,
          totalQuestions: 5,
          attempts: 1,
          pendingReviewSections: ['m3-s1'],
          lastMissedQuestionIds: ['m3-q1'],
        },
      },
      recentAttempts: [],
    };

    render(
      <SkillTree
        profile={SAMPLE_PROFILE}
        progress={richProgress}
        onOpenModule={onOpenMod}
        onOpenResources={onOpenRes}
        onChangeReadingLevel={onDepth}
      />
    );
    expect(screen.getByText(/Welcome back, Alex!/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Recommended first:/i).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: 'Pro' }));
    expect(onDepth).toHaveBeenCalledWith('pro');
    await user.click(screen.getByRole('button', { name: /Downloads & Certificate/i }));
    expect(onOpenRes).toHaveBeenCalled();
    await user.click(screen.getByTitle(/Pattern Seeker/i));
    expect(onOpenMod).toHaveBeenCalledWith('m1');

    // [BDD: Downloading a personalized Mastery Certificate and Study Guides]
    render(<ResourcesHub profile={SAMPLE_PROFILE} progress={richProgress} onBack={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /Download Certificate/i }));
    await user.click(screen.getByRole('button', { name: /Export Progress/i }));
    await user.click(screen.getAllByRole('button', { name: /Download \(/i })[0]);
    await user.click(screen.getAllByRole('button', { name: /Print \/ PDF/i })[0]);
    expect(window.open).toHaveBeenCalled();
  });
});

describe('App end-to-end component integration', () => {
  it('handles full navigation, theme switching, error banner dismiss, and profile switching', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'listProfiles').mockResolvedValue([SAMPLE_PROFILE]);
    vi.spyOn(api, 'getProgress').mockResolvedValue(EMPTY_PROGRESS);
    vi.spyOn(api, 'updateProfile')
      .mockRejectedValueOnce(new Error('Depth save failed'))
      .mockResolvedValue({ ...SAMPLE_PROFILE, readingLevel: 'pro' });

    render(<App />);
    expect(await screen.findByText('Alex')).toBeInTheDocument();

    // Theme controls & storage sync
    await user.click(screen.getByLabelText('Light theme'));
    expect(localStorage.getItem('color-scheme')).toBe('light');
    await user.click(screen.getByLabelText('Dark theme'));
    expect(localStorage.getItem('color-scheme')).toBe('dark');
    window.dispatchEvent(new StorageEvent('storage', { key: 'color-scheme' }));
    await user.click(screen.getByLabelText('System theme'));
    expect(localStorage.getItem('color-scheme')).toBeNull();

    // Select profile -> trigger error banner -> dismiss
    await user.click(screen.getByRole('button', { name: /^Alex/i }));
    expect(await screen.findByText(/Welcome back, Alex!/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Pro' }));
    expect(await screen.findByText('Depth save failed')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText('Depth save failed')).not.toBeInTheDocument();

    // Succeed depth update, open resources & module, click brand home, switch profile
    await user.click(screen.getByRole('button', { name: 'Pro' }));
    await user.click(screen.getByRole('button', { name: /^Resources$/i }));
    expect(screen.getByText(/Downloadable Family AI Toolkit/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Back/i }));

    await user.click(screen.getByRole('button', { name: /Continue: 1\./i }));
    expect(screen.getByText(CURRICULUM_MODULES[0].title)).toBeInTheDocument();
    expect(window.location.hash).toBe('#/module/m1');
    await user.click(screen.getByRole('button', { name: /Interactive Lab/i }));
    expect(window.location.hash).toBe('#/module/m1/lab');
    await user.click(screen.getByRole('button', { name: /LearnAboutAI/i }));
    expect(screen.getByText(/Welcome back, Alex!/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Recommended first:/i).length).toBeGreaterThan(0);
    expect(window.location.hash).toBe('#/tree');

    await user.click(screen.getByRole('button', { name: /Alex/i }));
    expect(screen.getByText(/Who's learning AI today\?/i)).toBeInTheDocument();
    expect(window.location.hash).toBe('#/');
  });
});

describe('Phase 4 enhancements: FamilyDashboard, SpacedReviewBanner & progress import', () => {
  it('renders FamilyDashboard summary cards, struggling sections, and paginated attempts', async () => {
    const user = userEvent.setup();
    const onJump = vi.fn();
    vi.spyOn(api, 'getFamilySummary').mockResolvedValue([
      {
        profileId: SAMPLE_PROFILE.id,
        name: 'Alex',
        avatar: 'fox',
        color: '#10b981',
        readingLevel: 'standard',
        hasPin: false,
        masteredCount: 2,
        totalVisibleModules: 12,
        totalAttempts: 12,
        lastActivityAt: '2026-12-15T10:00:00Z',
        strugglingSections: [
          {
            moduleId: 'm1',
            sectionId: 'm1-s1',
            sectionTitle: 'Rules vs. Learning from Examples',
            missCount: 2,
          },
        ],
      },
    ]);
    vi.spyOn(api, 'getAttempts').mockResolvedValue({
      attempts: [
        {
          id: 'a1',
          moduleId: 'm1',
          score: 4,
          total: 5,
          passed: false,
          missedSections: ['m1-s1'],
          createdAt: '2026-12-15T10:00:00Z',
        },
      ],
      total: 12,
      limit: 10,
      offset: 0,
    });

    render(
      <FamilyDashboard activeProfile={SAMPLE_PROFILE} onBack={vi.fn()} onJumpToSection={onJump} />
    );
    expect(await screen.findByText(/Family Progress Dashboard/i)).toBeInTheDocument();
    expect(await screen.findByText(/Rules vs. Learning from Examples/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Review' }));
    expect(onJump).toHaveBeenCalledWith('m1', 'm1-s1');
    await user.click(await screen.findByRole('button', { name: /Older/i }));
    await waitFor(() => expect(api.getAttempts).toHaveBeenCalledWith(SAMPLE_PROFILE.id, 10, 10));
  });

  it('renders SpacedReviewBanner and handles Review & Mark Refreshed actions', async () => {
    const user = userEvent.setup();
    const onReview = vi.fn();
    const onRefresh = vi.fn();
    render(
      <SpacedReviewBanner
        dueReviews={[
          {
            moduleId: 'm1',
            sectionId: 'm1-s1',
            moduleTitle: 'What is AI & Machine Learning?',
            sectionTitle: 'Rules vs. Learning from Examples',
            nextReviewAt: '2026-12-01T00:00:00Z',
            intervalDays: 3,
            stage: 0,
          },
        ]}
        onReviewSection={onReview}
        onMarkRefreshed={onRefresh}
      />
    );
    await user.click(screen.getByRole('button', { name: /^Review$/i }));
    expect(onReview).toHaveBeenCalledWith('m1', 'm1-s1');
    await user.click(screen.getByRole('button', { name: /Mark Refreshed/i }));
    expect(onRefresh).toHaveBeenCalledWith('m1', 'm1-s1');
  });

  it('previews, rejects invalid, and imports JSON progress backup in ResourcesHub', async () => {
    const user = userEvent.setup();
    const onImported = vi.fn();
    vi.spyOn(api, 'importProgress').mockResolvedValue({
      imported: true,
      progress: { completedSections: { m1: ['m1-s1'] }, modules: {}, recentAttempts: [] },
    });

    render(
      <ResourcesHub
        profile={SAMPLE_PROFILE}
        progress={EMPTY_PROGRESS}
        onBack={vi.fn()}
        onProgressImported={onImported}
      />
    );
    const input = screen.getByLabelText('Import progress backup JSON file') as HTMLInputElement;

    const badFile = new File(['{"nope":true}'], 'bad.json', { type: 'application/json' });
    fireEvent.change(input, { target: { files: [badFile] } });
    expect(
      await screen.findByText(/does not look like a LearnAboutAI progress export/i)
    ).toBeInTheDocument();

    const validJson = JSON.stringify({
      progress: {
        completedSections: { m1: ['m1-s1', 'm1-s2'] },
        modules: { m1: { mastered: true, bestScore: 5, totalQuestions: 5, attempts: 1 } },
      },
    });
    const goodFile = new File([validJson], 'backup.json', { type: 'application/json' });
    fireEvent.change(input, { target: { files: [goodFile] } });
    expect(await screen.findByText(/Restore Progress Backup\?/i)).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Confirm Restore' }));
    await waitFor(() => expect(onImported).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(/Progress restored from backup.json/i)).toBeInTheDocument();
  });
});
