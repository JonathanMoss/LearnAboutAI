export type ReadingLevel = 'explorer' | 'standard' | 'pro';

export interface DepthText {
  explorer: string;
  standard: string;
  pro: string;
}

export interface LessonCallout {
  label: string;
  text: string;
  tone: 'tip' | 'warning' | 'aha';
}

export interface LessonSection {
  id: string;
  title: string;
  tagline: string;
  body: DepthText;
  keyTakeaway: DepthText;
  realWorldExample: string;
  bullets?: string[];
  callout?: LessonCallout;
}

export interface QuizQuestionVariant {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizQuestion extends QuizQuestionVariant {
  id: string;
  sectionId: string;
  retryVariant?: QuizQuestionVariant;
}

export type LabType =
  | 'classifier'
  | 'neural-net'
  | 'maze-mouse'
  | 'walking-bots'
  | 'llm-studio'
  | 'local-llm-hardware'
  | 'agent-loop'
  | 'mcp-sandbox'
  | 'corporate-safeguards'
  | 'ai-coding-studio'
  | 'real-world-projects'
  | 'antigravity-studio';

export interface ReferenceLink {
  title: string;
  url: string;
  note: string;
}

export interface ModuleDefinition {
  id: string;
  order: number;
  shortTitle: string;
  title: string;
  subtitle: string;
  track: 'core' | 'corporate' | 'coding' | 'antigravity';
  prerequisites: string[];
  estimatedMinutes: number;
  badgeName: string;
  badgeIcon: string;
  accent: string;
  labType: LabType;
  labTitle: string;
  labGoal: string;
  sections: LessonSection[];
  quiz: QuizQuestion[];
  references?: ReferenceLink[];
  lastReviewed?: string;
}

export interface Profile {
  id: string;
  name: string;
  avatar: string;
  color: string;
  readingLevel: ReadingLevel;
  includeCorporate: boolean;
  includeCoding: boolean;
  includeAntigravity: boolean;
  hasPin: boolean;
  createdAt: string;
}

export interface ModuleProgressState {
  moduleId: string;
  mastered: boolean;
  masteredAt: string | null;
  bestScore: number;
  totalQuestions: number;
  attempts: number;
  pendingReviewSections: string[];
  lastMissedQuestionIds: string[];
}

export interface QuizAttemptSummary {
  id: string;
  moduleId: string;
  score: number;
  total: number;
  passed: boolean;
  missedSections: string[];
  createdAt: string;
}

export interface DueConceptReview {
  moduleId: string;
  sectionId: string;
  moduleTitle: string;
  sectionTitle: string;
  nextReviewAt: string;
  intervalDays: number;
  stage: number;
}

export interface StrugglingSectionSummary {
  moduleId: string;
  sectionId: string;
  sectionTitle: string;
  missCount: number;
}

export interface FamilyProfileSummary {
  profileId: string;
  name: string;
  avatar: string;
  color: string;
  readingLevel: ReadingLevel;
  hasPin: boolean;
  masteredCount: number;
  totalVisibleModules: number;
  totalAttempts: number;
  lastActivityAt: string | null;
  strugglingSections: StrugglingSectionSummary[];
}

export interface PaginatedAttemptsResponse {
  attempts: QuizAttemptSummary[];
  total: number;
  limit: number;
  offset: number;
}

export interface ProgressSnapshot {
  completedSections: Record<string, string[]>;
  modules: Record<string, ModuleProgressState>;
  recentAttempts: QuizAttemptSummary[];
  dueReviews?: DueConceptReview[];
}

export type QuizVariantMode = 'primary' | 'retry';

export interface ActiveQuizQuestion extends QuizQuestionVariant {
  id: string;
  sectionId: string;
}

export interface QuizSubmissionRequest {
  moduleId: string;
  answers: Record<string, number>;
}

export interface GradedQuestionDetail {
  questionId: string;
  sectionId: string;
  sectionTitle: string;
  prompt: string;
  selectedIndex: number;
  correctIndex: number;
  correct: boolean;
  explanation: string;
}

export interface QuizSubmissionResponse {
  passed: boolean;
  score: number;
  total: number;
  variant: QuizVariantMode;
  details: GradedQuestionDetail[];
  moduleState: ModuleProgressState;
}

export interface SectionCompleteResponse {
  moduleId: string;
  completedSections: string[];
  moduleState: ModuleProgressState | null;
  dueReviews?: DueConceptReview[];
}

export interface ProgressImportPayload {
  completedSections: Record<string, string[]>;
  modules: Record<string, Partial<ModuleProgressState>>;
}
