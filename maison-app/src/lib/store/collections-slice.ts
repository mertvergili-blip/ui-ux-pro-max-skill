import type { StateCreator } from "zustand";
import type { MaisonStore } from "./index";
import type { CollectionFolder, ProjectImage, IterationEntry, ProjectNote } from "./types";
import { uid } from "../uid";

export interface CollectionsSlice {
  collections: CollectionFolder[];
  addCollection: (c: Omit<CollectionFolder, "id">) => string;
  updateCollection: (id: string, patch: Partial<Omit<CollectionFolder, "id">>) => void;
  removeCollection: (id: string) => void;
  restoreCollection: (c: CollectionFolder, index: number) => void;
  addProjectImage: (folderId: string, dataUrl: string) => void;
  removeProjectImage: (folderId: string, imageId: string) => void;
  restoreProjectImage: (folderId: string, image: ProjectImage) => void;
  setProjectImageInsight: (folderId: string, imageId: string, insight: string) => void;

  iterationLogs: IterationEntry[];
  addIterationEntry: (e: Omit<IterationEntry, "id" | "createdAt">) => void;
  removeIterationEntry: (id: string) => void;
  restoreIterationEntry: (e: IterationEntry) => void;

  projectNotes: ProjectNote[];
  addProjectNote: (n: Omit<ProjectNote, "id" | "createdAt">) => void;
  removeProjectNote: (id: string) => void;
  restoreProjectNote: (n: ProjectNote, index: number) => void;
}

export const createCollectionsSlice: StateCreator<MaisonStore, [], [], CollectionsSlice> = (
  set
) => ({
  collections: [],
  addCollection: (c) => {
    const id = uid("col");
    set((s) => ({ collections: [...s.collections, { ...c, id }] }));
    return id;
  },
  updateCollection: (id, patch) =>
    set((s) => ({ collections: s.collections.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
  removeCollection: (id) =>
    set((s) => ({ collections: s.collections.filter((c) => c.id !== id) })),
  restoreCollection: (c, index) =>
    set((s) => {
      const next = [...s.collections];
      next.splice(Math.min(index, next.length), 0, c);
      return { collections: next };
    }),
  addProjectImage: (folderId, dataUrl) =>
    set((s) => ({
      collections: s.collections.map((c) =>
        c.id === folderId
          ? {
              ...c,
              images: [
                ...(c.images ?? []),
                { id: uid("img"), dataUrl, createdAt: Date.now() },
              ],
            }
          : c
      ),
    })),
  removeProjectImage: (folderId, imageId) =>
    set((s) => ({
      collections: s.collections.map((c) =>
        c.id === folderId
          ? { ...c, images: (c.images ?? []).filter((img) => img.id !== imageId) }
          : c
      ),
    })),
  restoreProjectImage: (folderId, image) =>
    set((s) => ({
      collections: s.collections.map((c) =>
        c.id === folderId ? { ...c, images: [...(c.images ?? []), image] } : c
      ),
    })),
  setProjectImageInsight: (folderId, imageId, insight) =>
    set((s) => ({
      collections: s.collections.map((c) =>
        c.id === folderId
          ? {
              ...c,
              images: (c.images ?? []).map((img) =>
                img.id === imageId ? { ...img, insight } : img
              ),
            }
          : c
      ),
    })),

  iterationLogs: [],
  addIterationEntry: (e) =>
    set((s) => ({
      iterationLogs: [
        { ...e, id: uid("iter"), createdAt: Date.now() },
        ...s.iterationLogs,
      ],
    })),
  removeIterationEntry: (id) =>
    set((s) => ({
      iterationLogs: s.iterationLogs.filter((e) => e.id !== id),
    })),
  restoreIterationEntry: (e) =>
    set((s) => ({ iterationLogs: [e, ...s.iterationLogs] })),

  projectNotes: [],
  addProjectNote: (n) =>
    set((s) => ({
      projectNotes: [
        { ...n, id: uid("note"), createdAt: Date.now() },
        ...s.projectNotes,
      ],
    })),
  removeProjectNote: (id) =>
    set((s) => ({
      projectNotes: s.projectNotes.filter((n) => n.id !== id),
    })),
  restoreProjectNote: (n, index) =>
    set((s) => {
      const next = [...s.projectNotes];
      next.splice(Math.min(index, next.length), 0, n);
      return { projectNotes: next };
    }),
});
