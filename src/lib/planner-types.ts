export type Priority = "High" | "Medium" | "Low";
export type Task = { id: string; title: string; deadline: string; priority: Priority; duration: number; done: boolean };
export type { Schedule, Slot } from "./ai.functions";
