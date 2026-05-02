// src/app/stores/useBatchStore.ts
import { create } from 'zustand';
import type { Batch, BatchFile, ParsedModule } from '../types';
import * as api from '../services/api';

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
    await get().fetchBatch(batchId);
    set({ loading: false });
  },
}));