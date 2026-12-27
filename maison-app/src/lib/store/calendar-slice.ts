import type { StateCreator } from "zustand";
import type { MaisonStore } from "./index";
import type { CalendarEvent } from "./types";
import { dateKey, fromKey } from "../dates";
import { uid } from "../uid";

export interface CalendarSlice {
  calendarEvents: CalendarEvent[];
  addCalendarEvent: (date: string, text: string, time?: string) => string;
  removeCalendarEvent: (id: string) => void;
  restoreCalendarEvent: (e: CalendarEvent) => void;
}

export const eventKey = (e: CalendarEvent) => dateKey(new Date(e.year, e.month, e.day));

export const byTime = (a: CalendarEvent, b: CalendarEvent) =>
  (a.time ?? "").localeCompare(b.time ?? "");

export const createCalendarSlice: StateCreator<MaisonStore, [], [], CalendarSlice> = (set) => ({
  calendarEvents: [],
  addCalendarEvent: (date, text, time) => {
    const id = uid("ce");
    const d = fromKey(date);
    set((s) => ({
      calendarEvents: [
        ...s.calendarEvents,
        { id, day: d.getDate(), month: d.getMonth(), year: d.getFullYear(), text, time },
      ],
    }));
    return id;
  },
  removeCalendarEvent: (id) =>
    set((s) => ({ calendarEvents: s.calendarEvents.filter((e) => e.id !== id) })),
  restoreCalendarEvent: (e) => set((s) => ({ calendarEvents: [...s.calendarEvents, e] })),
});
