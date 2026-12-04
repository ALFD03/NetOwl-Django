import { apiClient } from '@/shared/lib/api/client';

import type { StageDraft, TagEntry } from '../types';

export const saveStage = async (stage: StageDraft) =>
  (await apiClient.post<{ message: string }>('/api/project/catalog/stages/', stage)).data;

export const saveTagRules = async (tags: TagEntry[]) =>
  (await apiClient.post<{ message: string }>('/api/project/catalog/tags/batch/', { tags })).data;
