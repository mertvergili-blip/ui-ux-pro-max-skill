import type { SuggestionType } from "../classify";

export type { SuggestionType };

export type ViewName = "today" | "calendar" | "projects" | "journal" | "discover" | "settings";
export type ProjectsTab = "projects" | "materials" | "map";
export type JournalTab = "journal" | "notes";

export type MoodKey = "flowing" | "calm" | "stressed" | "grounded" | "tired";

export interface Subtask {
  id: string;
  text: string;
  done: boolean;
}

export interface Task {
  id: string;
  text: string;
  done: boolean;
  dueDate?: string; // YYYY-MM-DD, absent = "someday"
  completedOn?: string; // YYYY-MM-DD
  projectId?: string;
  estimatedMinutes?: number;
  subtasks?: Subtask[];
}

export interface JournalDay {
  date: string; // YYYY-MM-DD
  mood: MoodKey | null;
  reflection: string;
}

export interface AiNote {
  id: string;
  type: SuggestionType;
  content: string;
  createdAt: number;
}

export interface Material {
  id: string;
  name: string;
  supplier: string;
  costNote: string;
  sampleNote: string;
  colorTag: string;
  imageUrl?: string;
  createdAt: number;
  linkedCollectionIds?: string[];
}

export interface IterationEntry {
  id: string;
  collectionId: string;
  whatDidntWork: string;
  why: string;
  createdAt: number;
}

export interface ProjectNote {
  id: string;
  collectionId: string;
  text: string;
  insight?: string;
  insightSource?: "ai" | "local";
  createdAt: number;
}

export interface ProjectImage {
  id: string;
  dataUrl: string; // "/api/images/…", or an inline data URL for older photos
  insight?: string;
  createdAt: number;
}

export interface CollectionFolder {
  id: string;
  name: string;
  status: string; // "In Progress" | "Archived"
  accent: string;
  sub: string;
  deadlineDate?: string; // YYYY-MM-DD
  images?: ProjectImage[];
}

export interface CalendarEvent {
  id: string;
  day: number;
  month: number; // 0-indexed, matches Date.getMonth()
  year: number;
  time?: string; // HH:MM
  text: string;
}

export interface RunwayPhoto {
  id: string;
  dataUrl: string;
  designer: string;
  season: string;
  createdAt: number;
}

export const MOOD_LABEL: Record<MoodKey, string> = {
  flowing: "Akışta",
  calm: "Sakin",
  grounded: "Dengeli",
  tired: "Yorgun",
  stressed: "Gergin",
};

export const MOOD_COLOR: Record<MoodKey, string> = {
  flowing: "#f0a02b",
  calm: "#3f74ff",
  grounded: "#4db389",
  tired: "#8d86a6",
  stressed: "#ef4a30",
};
