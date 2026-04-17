/**
 * Dashboard summary and today's plan routes for NEVERLATE.AI
 */

import { Router } from "express";
import { db } from "@workspace/db";
import { assignmentsTable } from "@workspace/db";
import { enrichAssignment, generateTodaysPlan } from "../lib/ai-logic.js";

const router = Router();

// GET /api/dashboard/summary — get summary stats for the dashboard
router.get("/summary", async (req, res) => {
  try {
    const rows = await db.select().from(assignmentsTable);
    const enriched = rows.map(enrichAssignment);

    const now = new Date();
    const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const totalAssignments = rows.length;
    const completedAssignments = rows.filter((r) => r.completed).length;
    const overdueAssignments = enriched.filter((a) => a.isOverdue).length;
    const dueTodayCount = enriched.filter(
      (a) => !a.completed && a.daysUntilDeadline >= 0 && a.daysUntilDeadline <= 1
    ).length;
    const dueThisWeekCount = enriched.filter(
      (a) =>
        !a.completed &&
        a.daysUntilDeadline >= 0 &&
        new Date(a.deadline) <= weekFromNow
    ).length;
    const highPriorityCount = enriched.filter(
      (a) => !a.completed && a.priority === "high"
    ).length;

    // Group by subject
    const subjectMap = new Map<string, number>();
    rows.filter((r) => !r.completed).forEach((r) => {
      subjectMap.set(r.subject, (subjectMap.get(r.subject) ?? 0) + 1);
    });
    const bySubject = Array.from(subjectMap.entries()).map(([subject, count]) => ({
      subject,
      count,
    }));

    // Group by difficulty
    const diffMap = new Map<string, number>();
    rows.filter((r) => !r.completed).forEach((r) => {
      diffMap.set(r.difficulty, (diffMap.get(r.difficulty) ?? 0) + 1);
    });
    const byDifficulty = Array.from(diffMap.entries()).map(([difficulty, count]) => ({
      difficulty,
      count,
    }));

    res.json({
      totalAssignments,
      completedAssignments,
      overdueAssignments,
      dueTodayCount,
      dueThisWeekCount,
      highPriorityCount,
      bySubject,
      byDifficulty,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get dashboard summary");
    res.status(500).json({ error: "Failed to fetch dashboard summary" });
  }
});

// GET /api/dashboard/today — get today's recommended study plan
router.get("/today", async (req, res) => {
  try {
    const rows = await db.select().from(assignmentsTable);
    const plan = generateTodaysPlan(rows);
    res.json(plan);
  } catch (err) {
    req.log.error({ err }, "Failed to get today's plan");
    res.status(500).json({ error: "Failed to generate today's plan" });
  }
});

export default router;
