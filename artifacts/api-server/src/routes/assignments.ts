/**
 * Assignment CRUD routes for NEVERLATE.AI
 * All assignments are enriched with AI-computed fields before returning.
 */

import { Router } from "express";
import { db } from "@workspace/db";
import { assignmentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateAssignmentBody,
  UpdateAssignmentBody,
  GetAssignmentParams,
  UpdateAssignmentParams,
  DeleteAssignmentParams,
} from "@workspace/api-zod";
import { enrichAssignment } from "../lib/ai-logic.js";

const router = Router();

// GET /api/assignments — list all assignments enriched with AI data
router.get("/", async (req, res) => {
  try {
    const rows = await db.select().from(assignmentsTable).orderBy(assignmentsTable.createdAt);
    const enriched = rows.map(enrichAssignment);
    // Sort by priority score descending (highest urgency first)
    enriched.sort((a, b) => b.priorityScore - a.priorityScore);
    res.json(enriched);
  } catch (err) {
    req.log.error({ err }, "Failed to list assignments");
    res.status(500).json({ error: "Failed to fetch assignments" });
  }
});

// POST /api/assignments — create a new assignment
router.post("/", async (req, res) => {
  const parsed = CreateAssignmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.flatten() });
    return;
  }

  const { title, subject, deadline, difficulty, estimatedHours } = parsed.data;

  try {
    const [row] = await db
      .insert(assignmentsTable)
      .values({
        title,
        subject,
        deadline: new Date(deadline as unknown as string),
        difficulty,
        estimatedHours,
      })
      .returning();

    res.status(201).json(enrichAssignment(row));
  } catch (err) {
    req.log.error({ err }, "Failed to create assignment");
    res.status(500).json({ error: "Failed to create assignment" });
  }
});

// GET /api/assignments/:id — get one assignment
router.get("/:id", async (req, res) => {
  const parsed = GetAssignmentParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  try {
    const [row] = await db
      .select()
      .from(assignmentsTable)
      .where(eq(assignmentsTable.id, parsed.data.id));

    if (!row) {
      res.status(404).json({ error: "Assignment not found" });
      return;
    }

    res.json(enrichAssignment(row));
  } catch (err) {
    req.log.error({ err }, "Failed to get assignment");
    res.status(500).json({ error: "Failed to fetch assignment" });
  }
});

// PUT /api/assignments/:id — update an assignment
router.put("/:id", async (req, res) => {
  const paramsParsed = UpdateAssignmentParams.safeParse({ id: Number(req.params.id) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const bodyParsed = UpdateAssignmentBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "Invalid request body", details: bodyParsed.error.flatten() });
    return;
  }

  const updates: Record<string, unknown> = {};
  const { title, subject, deadline, difficulty, estimatedHours, completed } = bodyParsed.data;
  if (title !== undefined) updates.title = title;
  if (subject !== undefined) updates.subject = subject;
  if (deadline !== undefined) updates.deadline = new Date(deadline as unknown as string);
  if (difficulty !== undefined) updates.difficulty = difficulty;
  if (estimatedHours !== undefined) updates.estimatedHours = estimatedHours;
  if (completed !== undefined) updates.completed = completed;

  try {
    const [row] = await db
      .update(assignmentsTable)
      .set(updates)
      .where(eq(assignmentsTable.id, paramsParsed.data.id))
      .returning();

    if (!row) {
      res.status(404).json({ error: "Assignment not found" });
      return;
    }

    res.json(enrichAssignment(row));
  } catch (err) {
    req.log.error({ err }, "Failed to update assignment");
    res.status(500).json({ error: "Failed to update assignment" });
  }
});

// DELETE /api/assignments/:id — delete an assignment
router.delete("/:id", async (req, res) => {
  const parsed = DeleteAssignmentParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  try {
    await db.delete(assignmentsTable).where(eq(assignmentsTable.id, parsed.data.id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to delete assignment");
    res.status(500).json({ error: "Failed to delete assignment" });
  }
});

export default router;
