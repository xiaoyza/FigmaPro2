// src/app/stores/useCandidateGroupStore.ts
import { create } from 'zustand';
import type { CandidateGroup, OpRecord } from '../types';
import * as api from '../services/api';

interface CandidateGroupState {
  groups: CandidateGroup[];
  selectedGroup: CandidateGroup | null;
  opRecords: Record<string, OpRecord[]>;
  loading: boolean;
  error: string | null;

  fetchGroups: () => Promise<void>;
  fetchGroup: (id: string) => Promise<void>;
  selectGroup: (group: CandidateGroup | null) => void;
  confirmGroup: (id: string) => Promise<void>;
  keepBaseline: (id: string) => Promise<void>;
  returnRetag: (id: string, reason: string) => Promise<void>;
  rejectGroup: (id: string, reason: string) => Promise<void>;
  ingestGroup: (id: string) => Promise<void>;
  splitGroup: (id: string, templates: unknown[]) => Promise<void>;
  batchIngest: (ids: string[]) => Promise<{ succeeded: string[]; failed: string[] }>;
  batchReturn: (ids: string[]) => Promise<{ succeeded: string[]; failed: string[] }>;
  fetchOpRecords: (groupId: string) => Promise<void>;
}

export const useCandidateGroupStore = create<CandidateGroupState>((set, get) => ({
  groups: [],
  selectedGroup: null,
  opRecords: {},
  loading: false,
  error: null,

  fetchGroups: async () => {
    set({ loading: true, error: null });
    try {
      const res = await api.fetchCandidateGroups();
      if (res.success) {
        set({ groups: res.data, loading: false });
      }
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
    }
  },

  fetchGroup: async (id) => {
    const res = await api.fetchCandidateGroup(id);
    if (res.success) {
      set({ selectedGroup: res.data });
    }
  },

  selectGroup: (group) => set({ selectedGroup: group }),

  confirmGroup: async (id) => {
    set({ loading: true });
    await api.confirmCandidateGroup(id);
    await get().fetchGroups();
  },

  keepBaseline: async (id) => {
    set({ loading: true });
    await api.keepBaseline(id);
    await get().fetchGroups();
  },

  returnRetag: async (id, reason) => {
    set({ loading: true });
    await api.returnRetag(id, reason);
    await get().fetchGroups();
  },

  rejectGroup: async (id, reason) => {
    set({ loading: true });
    await api.rejectCandidateGroup(id, reason);
    await get().fetchGroups();
  },

  ingestGroup: async (id) => {
    set({ loading: true });
    await api.ingestCandidateGroup(id);
    await get().fetchGroups();
  },

  splitGroup: async (id, templates) => {
    set({ loading: true });
    await api.splitCandidateGroup(id, templates);
    await get().fetchGroups();
  },

  batchIngest: async (ids) => {
    set({ loading: true });
    const res = await api.batchIngestCandidateGroups(ids);
    await get().fetchGroups();
    set({ loading: false });
    return res.data;
  },

  batchReturn: async (ids) => {
    set({ loading: true });
    const res = await api.batchReturnCandidateGroups(ids);
    await get().fetchGroups();
    set({ loading: false });
    return res.data;
  },

  fetchOpRecords: async (groupId) => {
    const res = await api.fetchOpRecords(groupId);
    if (res.success) {
      set(state => ({
        opRecords: { ...state.opRecords, [groupId]: res.data },
      }));
    }
  },
}));