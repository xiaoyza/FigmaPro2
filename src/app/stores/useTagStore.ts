// src/app/stores/useTagStore.ts
import { create } from 'zustand';
import type { TagCard } from '../types';
import * as api from '../services/api';

interface TagState {
  tags: TagCard[];
  loading: boolean;
  error: string | null;

  fetchTags: (batchId: string) => Promise<void>;
  updateTag: (tagId: string, updates: Partial<TagCard>) => void;
  removeTag: (tagId: string) => void;
  renameTag: (oldName: string, newName: string) => Promise<void>;
  mergeTags: (sourceTag: string, targetTag: string) => Promise<void>;
  deleteTag: (tagName: string) => Promise<void>;
  saveTags: (batchId: string) => Promise<void>;
}

export const useTagStore = create<TagState>((set, get) => ({
  tags: [],
  loading: false,
  error: null,

  fetchTags: async (batchId: string) => {
    set({ loading: true, error: null });
    try {
      const res = await api.fetchTags(batchId);
      if (res.success) {
        set({ tags: res.data, loading: false });
      }
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
    }
  },

  updateTag: (tagId, updates) => {
    set(state => ({
      tags: state.tags.map(t => t.id === tagId ? { ...t, ...updates } : t),
    }));
  },

  removeTag: (tagId) => {
    set(state => ({
      tags: state.tags.filter(t => t.id !== tagId),
    }));
  },

  renameTag: async (oldName, newName) => {
    set({ loading: true });
    await api.renameTag(oldName, newName);
    set(state => ({
      tags: state.tags.map(t => t.name === oldName ? { ...t, name: newName } : t),
      loading: false,
    }));
  },

  mergeTags: async (sourceTag, targetTag) => {
    set({ loading: true });
    await api.mergeTags(sourceTag, targetTag);
    set(state => ({
      tags: state.tags.filter(t => t.name !== sourceTag),
      loading: false,
    }));
  },

  deleteTag: async (tagName) => {
    set({ loading: true });
    await api.deleteTag(tagName);
    set(state => ({
      tags: state.tags.filter(t => t.name !== tagName),
      loading: false,
    }));
  },

  saveTags: async (batchId) => {
    set({ loading: true });
    const { tags } = get();
    await api.saveTags(batchId, tags);
    set({ loading: false });
  },
}));