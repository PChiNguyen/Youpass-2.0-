import { apiFetch } from '@/lib/api/client';

export type RubricTaskType = 'task1' | 'task2' | 'both';
export type RubricDocType = 'descriptor' | 'anchor_essay' | 'guideline';

export interface RubricDocItem {
  id: string;
  title: string;
  task_type: RubricTaskType;
  doc_type: RubricDocType;
  content: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RubricDocCreatePayload {
  title: string;
  task_type: RubricTaskType;
  doc_type: RubricDocType;
  content: string;
}

export function listRubrics(token: string): Promise<RubricDocItem[]> {
  return apiFetch<RubricDocItem[]>('/api/writing/rubrics/', { token });
}

export function createRubric(
  payload: RubricDocCreatePayload,
  token: string
): Promise<RubricDocItem> {
  return apiFetch<RubricDocItem>('/api/writing/rubrics/', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function uploadRubricFile(
  params: {
    file: File;
    taskType: RubricTaskType;
    docType: RubricDocType;
    title?: string;
  },
  token: string
): Promise<RubricDocItem> {
  const formData = new FormData();
  formData.append('file', params.file);
  formData.append('task_type', params.taskType);
  formData.append('doc_type', params.docType);
  if (params.title?.trim()) {
    formData.append('title', params.title.trim());
  }

  return apiFetch<RubricDocItem>('/api/writing/rubrics/upload', {
    method: 'POST',
    token,
    body: formData,
  });
}

export function seedDefaultRubrics(token: string): Promise<RubricDocItem[]> {
  return apiFetch<RubricDocItem[]>('/api/writing/rubrics/seed-defaults', {
    method: 'POST',
    token,
  });
}

export function toggleRubric(
  docId: string,
  isActive: boolean,
  token: string
): Promise<RubricDocItem> {
  return apiFetch<RubricDocItem>(`/api/writing/rubrics/${docId}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ is_active: isActive }),
  });
}

export function deleteRubric(docId: string, token: string): Promise<void> {
  return apiFetch<void>(`/api/writing/rubrics/${docId}`, {
    method: 'DELETE',
    token,
  });
}