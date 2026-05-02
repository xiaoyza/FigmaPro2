// src/app/services/api.ts

const API_BASE = '/api';
export const USE_MOCK = true; // 开关：true使用Mock，false使用真实API

// ========== API响应类型 ==========
interface ApiResponse<T> {
  data: T;
  success: boolean;
  error?: string;
}

// ========== 批次相关 ==========

export async function fetchBatch(batchId: string) {
  if (USE_MOCK) {
    const { mockBatch } = await import('../components/data/batchMock');
    return { data: mockBatch, success: true };
  }
  const res = await fetch(`${API_BASE}/batches/${batchId}`);
  return res.json();
}

export async function fetchFiles(batchId: string) {
  if (USE_MOCK) {
    const { mockFiles } = await import('../components/data/batchMock');
    return { data: mockFiles, success: true };
  }
  const res = await fetch(`${API_BASE}/batches/${batchId}/files`);
  return res.json();
}

export async function fetchTags(batchId: string) {
  if (USE_MOCK) {
    const { mockTagPool } = await import('../components/data/batchMock');
    return { data: mockTagPool, success: true };
  }
  const res = await fetch(`${API_BASE}/batches/${batchId}/tags`);
  return res.json();
}

export async function startParse(batchId: string) {
  if (USE_MOCK) {
    return { data: { taskId: 'parse-task-001' }, success: true };
  }
  const res = await fetch(`${API_BASE}/batches/${batchId}/parse:start`, { method: 'POST' });
  return res.json();
}

export async function uploadFiles(batchId: string, files: FileList) {
  if (USE_MOCK) {
    return { data: { uploaded: files.length }, success: true };
  }
  const formData = new FormData();
  Array.from(files).forEach(f => formData.append('files', f));
  const res = await fetch(`${API_BASE}/batches/${batchId}/files`, { method: 'POST', body: formData });
  return res.json();
}

export async function retryFileParse(fileId: string) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/files/${fileId}/parse:retry`, { method: 'POST' });
  return res.json();
}

export async function exportBatchJson(batchId: string) {
  if (USE_MOCK) {
    return { data: { downloadUrl: '/mock/export/batch.json' }, success: true };
  }
  const res = await fetch(`${API_BASE}/batches/${batchId}/export?format=json`);
  return res.json();
}

export async function submitForReview(batchId: string) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/batches/${batchId}/review:submit`, { method: 'POST' });
  return res.json();
}

// ========== 比对相关 ==========

export async function startComparison(batchId: string) {
  if (USE_MOCK) {
    return { data: { taskId: 'comparison-task-001' }, success: true };
  }
  const res = await fetch(`${API_BASE}/batches/${batchId}/module-comparison/start`, { method: 'POST' });
  return res.json();
}

export async function fetchComparisonProgress(batchId: string, taskId: string) {
  if (USE_MOCK) {
    return { data: { status: 'completed', progress: 100 }, success: true };
  }
  const res = await fetch(`${API_BASE}/batches/${batchId}/module-comparison/${taskId}/progress`);
  return res.json();
}

export async function cancelComparison(batchId: string, taskId: string) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/batches/${batchId}/module-comparison/${taskId}/cancel`, { method: 'POST' });
  return res.json();
}

export async function recomputeAlign(moduleId: string) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/modules/${moduleId}:recompute-align`, { method: 'POST' });
  return res.json();
}

export async function generateCandidateGroup(params: { tag: string; baselineModuleId: string }) {
  if (USE_MOCK) {
    return { data: { groupId: 'g-new-' + Date.now() }, success: true };
  }
  const res = await fetch(`${API_BASE}/candidate-groups`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return res.json();
}

// ========== 标签相关 ==========

export async function renameTag(oldName: string, newName: string) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/tags/${encodeURIComponent(oldName)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: newName }),
  });
  return res.json();
}

export async function mergeTags(sourceTag: string, targetTag: string) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/tags:merge`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ source: sourceTag, target: targetTag }),
  });
  return res.json();
}

export async function deleteTag(tagName: string) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/tags/${encodeURIComponent(tagName)}`, { method: 'DELETE' });
  return res.json();
}

export async function saveTags(batchId: string, tags: unknown[]) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/batches/${batchId}/tags:save`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tags }),
  });
  return res.json();
}

// ========== 模块相关 ==========

export async function updateModule(moduleId: string, updates: { tag?: string; ignored?: boolean }) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/modules/${moduleId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  return res.json();
}

export async function mergeModules(sourceId: string, targetId: string) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/modules:merge`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sourceId, targetId }),
  });
  return res.json();
}

export async function splitModule(moduleId: string, splitPoints: string[]) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/modules/${moduleId}:split`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ splitPoints }),
  });
  return res.json();
}

// ========== 候选模块组相关 ==========

export async function fetchCandidateGroups() {
  if (USE_MOCK) {
    const { mockCandidateGroups } = await import('../components/data/candidateMock');
    return { data: mockCandidateGroups, success: true };
  }
  const res = await fetch(`${API_BASE}/candidate-groups`);
  return res.json();
}

export async function fetchCandidateGroup(id: string) {
  if (USE_MOCK) {
    const { mockCandidateGroups } = await import('../components/data/candidateMock');
    const group = mockCandidateGroups.find(g => g.id === id);
    return { data: group, success: !!group };
  }
  const res = await fetch(`${API_BASE}/candidate-groups/${id}`);
  return res.json();
}

export async function confirmCandidateGroup(id: string) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/candidate-groups/${id}:confirm`, { method: 'POST' });
  return res.json();
}

export async function keepBaseline(id: string) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/candidate-groups/${id}:keep-baseline`, { method: 'POST' });
  return res.json();
}

export async function returnRetag(id: string, reason: string) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/candidate-groups/${id}:return-retag`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  return res.json();
}

export async function rejectCandidateGroup(id: string, reason: string) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/candidate-groups/${id}:reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  return res.json();
}

export async function ingestCandidateGroup(id: string) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/candidate-groups/${id}:ingest`, { method: 'POST' });
  return res.json();
}

export async function splitCandidateGroup(id: string, templates: unknown[]) {
  if (USE_MOCK) {
    return { data: { success: true }, success: true };
  }
  const res = await fetch(`${API_BASE}/candidate-groups/${id}:split`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ templates }),
  });
  return res.json();
}

export async function batchIngestCandidateGroups(ids: string[]) {
  if (USE_MOCK) {
    return { data: { succeeded: ids, failed: [] }, success: true };
  }
  const res = await fetch(`${API_BASE}/candidate-groups:batch-ingest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids }),
  });
  return res.json();
}

export async function batchReturnCandidateGroups(ids: string[]) {
  if (USE_MOCK) {
    return { data: { succeeded: ids, failed: [] }, success: true };
  }
  const res = await fetch(`${API_BASE}/candidate-groups:batch-return`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids }),
  });
  return res.json();
}

export async function fetchOpRecords(groupId: string) {
  if (USE_MOCK) {
    const { mockOpRecords } = await import('../components/data/candidateMock');
    return { data: mockOpRecords[groupId] ?? mockOpRecords.default, success: true };
  }
  const res = await fetch(`${API_BASE}/candidate-groups/${groupId}/op-records`);
  return res.json();
}

// ========== 文件预览/导出 ==========

export async function previewFile(fileId: string) {
  if (USE_MOCK) {
    return { data: { url: '/mock/preview/' + fileId }, success: true };
  }
  const res = await fetch(`${API_BASE}/files/${fileId}/preview`);
  return res.json();
}

export async function exportFileJson(fileId: string) {
  if (USE_MOCK) {
    return { data: { url: '/mock/export/file-' + fileId + '.json' }, success: true };
  }
  const res = await fetch(`${API_BASE}/files/${fileId}/export?format=json`);
  return res.json();
}