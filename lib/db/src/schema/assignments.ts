import { pgTable, serial, text, timestamp, real, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

// Assignment difficulty levels
export type Difficulty = "easy" | "medium" | "hard";

// Assignment priority levels
export type Priority = "high" | "medium" | "low";

// Assignments table — stores all student assignments
export const assignmentsTable = pgTable("assignments", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  subject: text("subject").notNull(),
  deadline: timestamp("deadline", { withTimezone: true }).notNull(),
  difficulty: text("difficulty").notNull().$type<Difficulty>(),
  estimatedHours: real("estimated_hours").notNull(),
  completed: boolean("completed").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Zod schema for creating an assignment (omit auto-generated fields)
export const insertAssignmentSchema = createInsertSchema(assignmentsTable).omit({
  id: true,
  completed: true,
  createdAt: true,
});

export type InsertAssignment = z.infer<typeof insertAssignmentSchema>;
export type Assignment = typeof assignmentsTable.$inferSelect;
