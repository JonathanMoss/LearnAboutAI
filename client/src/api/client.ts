import type {
  DueConceptReview,
  FamilyProfileSummary,
  PaginatedAttemptsResponse,
  Profile,
  ProgressSnapshot,
  QuizSubmissionRequest,
  QuizSubmissionResponse,
  ReadingLevel,
  SectionCompleteResponse,
} from '@learn-about-ai/shared';

const REQUEST_TIMEOUT_MS = 10_000;

export async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export const api = {
  async listProfiles(): Promise<Profile[]> {
    const data = await requestJson<{ profiles: Profile[] }>('/api/profiles');
    return data.profiles;
  },

  async createProfile(payload: {
    name: string;
    avatar: string;
    color: string;
    readingLevel: ReadingLevel;
    includeCorporate: boolean;
    includeCoding: boolean;
    includeAntigravity: boolean;
    pin?: string;
  }): Promise<Profile> {
    const data = await requestJson<{ profile: Profile }>('/api/profiles', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.profile;
  },

  async verifyPin(profileId: string, pin: string): Promise<boolean> {
    const data = await requestJson<{ valid: boolean }>(
      `/api/profiles/${encodeURIComponent(profileId)}/verify-pin`,
      {
        method: 'POST',
        body: JSON.stringify({ pin }),
      }
    );
    return data.valid;
  },

  async logoutPinSession(): Promise<void> {
    await requestJson('/api/profiles/logout', { method: 'POST' });
  },

  async updateProfile(
    profileId: string,
    payload: Partial<{
      name: string;
      avatar: string;
      color: string;
      readingLevel: ReadingLevel;
      includeCorporate: boolean;
      includeCoding: boolean;
      includeAntigravity: boolean;
      pin: string;
      clearPin: boolean;
    }>
  ): Promise<Profile> {
    const data = await requestJson<{ profile: Profile }>(
      `/api/profiles/${encodeURIComponent(profileId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return data.profile;
  },

  async deleteProfile(profileId: string): Promise<void> {
    await requestJson(`/api/profiles/${encodeURIComponent(profileId)}`, { method: 'DELETE' });
  },

  async getProgress(profileId: string): Promise<ProgressSnapshot> {
    return requestJson<ProgressSnapshot>(`/api/progress/${encodeURIComponent(profileId)}`);
  },

  async completeSection(
    profileId: string,
    moduleId: string,
    sectionId: string
  ): Promise<SectionCompleteResponse> {
    return requestJson(`/api/progress/${encodeURIComponent(profileId)}/section`, {
      method: 'POST',
      body: JSON.stringify({ moduleId, sectionId }),
    });
  },

  async getFamilySummary(): Promise<FamilyProfileSummary[]> {
    const data = await requestJson<{ summaries: FamilyProfileSummary[] }>('/api/profiles/summary');
    return data.summaries;
  },

  async getAttempts(
    profileId: string,
    limit = 10,
    offset = 0
  ): Promise<PaginatedAttemptsResponse> {
    return requestJson<PaginatedAttemptsResponse>(
      `/api/progress/${encodeURIComponent(profileId)}/attempts?limit=${limit}&offset=${offset}`
    );
  },

  async completeConceptReview(
    profileId: string,
    moduleId: string,
    sectionId: string
  ): Promise<{ dueReviews: DueConceptReview[] }> {
    return requestJson(`/api/progress/${encodeURIComponent(profileId)}/reviews/complete`, {
      method: 'POST',
      body: JSON.stringify({ moduleId, sectionId }),
    });
  },

  async importProgress(
    profileId: string,
    payload: unknown
  ): Promise<{ imported: boolean; progress: ProgressSnapshot }> {
    return requestJson(`/api/progress/${encodeURIComponent(profileId)}/import`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async submitQuiz(
    profileId: string,
    payload: QuizSubmissionRequest
  ): Promise<QuizSubmissionResponse> {
    return requestJson(`/api/progress/${encodeURIComponent(profileId)}/quiz`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
