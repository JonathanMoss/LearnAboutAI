import type { ModuleProgressState, Profile, ProgressSnapshot, ReadingLevel } from '../types/curriculum';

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
  ): Promise<{
    moduleId: string;
    completedSections: string[];
    moduleState: ModuleProgressState | null;
  }> {
    return requestJson(`/api/progress/${encodeURIComponent(profileId)}/section`, {
      method: 'POST',
      body: JSON.stringify({ moduleId, sectionId }),
    });
  },

  async submitQuiz(
    profileId: string,
    payload: {
      moduleId: string;
      score: number;
      total: number;
      missedSections: string[];
      missedQuestionIds: string[];
    }
  ): Promise<{
    passed: boolean;
    moduleState: ModuleProgressState;
  }> {
    return requestJson(`/api/progress/${encodeURIComponent(profileId)}/quiz`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
