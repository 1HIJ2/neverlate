/**
 * Chatbot route for NEVERLATE.AI
 * Uses rule-based AI logic to provide study advice
 */

import { Router } from "express";
import { db } from "@workspace/db";
import { assignmentsTable } from "@workspace/db";
import { SendChatMessageBody } from "@workspace/api-zod";
import { generateChatResponse } from "../lib/ai-logic.js";

const router = Router();

// POST /api/chat — send a message to the AI chatbot
router.post("/", async (req, res) => {
  const parsed = SendChatMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.flatten() });
    return;
  }

  try {
    // Fetch all assignments for context-aware responses
    const assignments = await db.select().from(assignmentsTable);

    const { reply, suggestions } = generateChatResponse(parsed.data.message, assignments);

    res.json({ reply, suggestions });
  } catch (err) {
    req.log.error({ err }, "Failed to process chat message");
    res.status(500).json({ error: "Failed to process chat message" });
  }
});

export default router;
