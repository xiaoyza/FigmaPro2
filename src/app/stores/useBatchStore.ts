// src/app/stores/useBatchStore.ts
import { create } from 'zustand';
import type { Batch, BatchFile, ParsedModule } from '../types';
import * as api from '../services/api';
import { USE_MOCK } from '../services/api';

// 格式化文件大小
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

interface BatchState {
  batch: Batch | null;
  files: BatchFile[];
  modules: Record<string, ParsedModule[]>;
  activeFileId: string | null;
  loading: boolean;
  error: string | null;

  // Actions
  fetchBatch: (batchId: string) => Promise<void>;
  fetchFiles: (batchId: string) => Promise<void>;
  setActiveFileId: (id: string | null) => void;
  uploadFiles: (batchId: string, files: FileList) => Promise<void>;
  startParse: (batchId: string) => Promise<void>;
  retryFileParse: (fileId: string) => Promise<void>;
  exportBatchJson: (batchId: string) => Promise<string | null>;
  submitForReview: (batchId: string) => Promise<void>;
}

export const useBatchStore = create<BatchState>((set, get) => ({
  batch: null,
  files: [],
  modules: {},
  activeFileId: null,
  loading: false,
  error: null,

  fetchBatch: async (batchId: string) => {
    set({ loading: true, error: null });
    try {
      const res = await api.fetchBatch(batchId);
      if (res.success) {
        set({ batch: res.data, loading: false });
      } else {
        set({ error: res.error ?? 'Failed to fetch batch', loading: false });
      }
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
    }
  },

  fetchFiles: async (batchId: string) => {
    set({ loading: true, error: null });
    try {
      const res = await api.fetchFiles(batchId);
      if (res.success) {
        set({ files: res.data, loading: false });
      }
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
    }
  },

  setActiveFileId: (id) => set({ activeFileId: id }),

  uploadFiles: async (batchId, files) => {
    set({ loading: true });
    await api.uploadFiles(batchId, files);

    // 在 Mock 模式下，从 FileList 创建可视化的文件条目
    if (USE_MOCK) {
      const newFiles: BatchFile[] = Array.from(files).map((file, index) => {
        const isPdf = file.name.toLowerCase().endsWith('.pdf');
        const isWord = file.name.toLowerCase().endsWith('.doc') || file.name.toLowerCase().endsWith('.docx');
        const fileType = isPdf ? 'pdf' : isWord ? 'word' : 'pdf';
        const codeLetter = String.fromCharCode(65 + (get().files.length + index)); // A, B, C...

        return {
          id: `f-${Date.now()}-${index}`,
          code: `文档${codeLetter}`,
          name: file.name,
          size: formatFileSize(file.size),
          type: fileType as 'pdf' | 'word',
          status: 'done' as const,
          progress: 100,
          pages: 0,
          modules: 0,
          tags: 0,
          time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
          aggregated: false,
        };
      });

      set((state) => ({
        files: [...state.files, ...newFiles],
        loading: false,
      }));
      return;
    }

    // 真实 API 模式
    await get().fetchFiles(batchId);
    set({ loading: false });
  },

  startParse: async (batchId) => {
    set({ loading: true });
    await api.startParse(batchId);
    await get().fetchBatch(batchId);
    set({ loading: false });
  },

  retryFileParse: async (fileId) => {
    set({ loading: true });
    await api.retryFileParse(fileId);
    const batch = get().batch;
    if (batch) {
      await get().fetchFiles(batch.id);
    }
    set({ loading: false });
  },

  exportBatchJson: async (batchId) => {
    const res = await api.exportBatchJson(batchId);
    return res.success ? res.data.downloadUrl : null;
  },

  submitForReview: async (batchId) => {
    set({ loading: true });
    await api.submitForReview(batchId);

    // 在 Mock 模式下直接更新 batch 状态
    if (USE_MOCK) {
      set((state) => ({
        batch: state.batch ? { ...state.batch, status: 'submitted' } : null,
        loading: false,
      }));
      return;
    }

    await get().fetchBatch(batchId);
    set({ loading: false });
  },
}));