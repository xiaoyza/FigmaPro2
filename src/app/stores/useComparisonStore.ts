// src/app/stores/useComparisonStore.ts
import { create } from 'zustand';
import type { ComparisonTask, AlignItem } from '../types';
import * as api from '../services/api';

interface ComparisonState {
  task: ComparisonTask | null;
  alignItems: AlignItem[];
  loading: boolean;

  startComparison: (batchId: string) => Promise<void>;
  fetchProgress: (batchId: string, taskId: string) => Promise<void>;
  cancelComparison: (batchId: string, taskId: string) => Promise<void>;
  setAlignItems: (items: AlignItem[]) => void;
  recomputeAlign: (moduleId: string) => Promise<void>;
  generateCandidateGroup: (params: { tag: string; baselineModuleId: string }) => Promise<string | null>;
  resetTask: () => void;
}

export const useComparisonStore = create<ComparisonState>((set, get) => ({
  task: null,
  alignItems: [],
  loading: false,

  startComparison: async (batchId) => {
    set({ loading: true });
    const res = await api.startComparison(batchId);
    if (res.success) {
      set({ task: res.data, loading: false });
    } else {
      set({ loading: false });
    }
  },

  fetchProgress: async (batchId, taskId) => {
    const res = await api.fetchComparisonProgress(batchId, taskId);
    if (res.success) {
      set({ task: res.data });
    }
  },

  cancelComparison: async (batchId, taskId) => {
    await api.cancelComparison(batchId, taskId);
    set({ task: null, alignItems: [] });
  },

  setAlignItems: (items) => set({ alignItems: items }),

  recomputeAlign: async (moduleId) => {
    set({ loading: true });
    await api.recomputeAlign(moduleId);
    set({ loading: false });
  },

  generateCandidateGroup: async (params) => {
    const res = await api.generateCandidateGroup(params);
    return res.success ? res.data.groupId : null;
  },

  resetTask: () => set({ task: null, alignItems: [] }),
}));