/**
 * AI Logic for NEVERLATE.AI
 * 
 * Rule-based algorithms for:
 * - Priority calculation (urgency + difficulty + time estimation)
 * - Suggested start date (accounting for procrastination bias)
 * - Daily study plan generation
 * - Chatbot responses
 */

import type { Assignment } from "@workspace/db";

export type Priority = "high" | "medium" | "low";

// Difficulty multipliers for start-time calculation
const DIFFICULTY_MULTIPLIERS = {
  easy: 1.0,
  medium: 1.5,
  hard: 2.5,
} as const;

// Procrastination buffer: students tend to underestimate time by this factor
const PROCRASTINATION_BUFFER = 1.3;

/**
 * Calculate how many days before the deadline a student should start.
 * Accounts for difficulty, estimated time, and procrastination tendency.
 */
export function calcStartDaysBeforeDeadline(
  estimatedHours: number,
  difficulty: Assignment["difficulty"]
): number {
  const multiplier = DIFFICULTY_MULTIPLIERS[difficulty];
  // Adjust for procrastination: assume 3 hours of productive work per day
  const productiveHoursPerDay = 3;
  const adjustedHours = estimatedHours * multiplier * PROCRASTINATION_BUFFER;
  const daysNeeded = Math.ceil(adjustedHours / productiveHoursPerDay);
  // Minimum 1 day, maximum 14 days look-ahead
  return Math.min(Math.max(daysNeeded, 1), 14);
}

/**
 * Calculate the suggested start date for an assignment.
 * Returns the date when the student should ideally begin.
 */
export function calcSuggestedStartDate(
  deadline: Date,
  estimatedHours: number,
  difficulty: Assignment["difficulty"]
): Date {
  const daysBeforeDeadline = calcStartDaysBeforeDeadline(estimatedHours, difficulty);
  const startDate = new Date(deadline);
  startDate.setDate(startDate.getDate() - daysBeforeDeadline);
  return startDate;
}

/**
 * Calculate priority score for an assignment (higher = more urgent).
 * 
 * Score components:
 * - Urgency (days until deadline): 0-60 points
 * - Difficulty: 0-30 points  
 * - Estimated time: 0-10 points
 */
export function calcPriorityScore(
  deadline: Date,
  estimatedHours: number,
  difficulty: Assignment["difficulty"],
  completed: boolean
): number {
  if (completed) return 0;

  const now = new Date();
  const daysUntilDeadline = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);

  // Urgency score: overdue = 60, due today = 50, scale down to 0 at 30+ days
  let urgencyScore: number;
  if (daysUntilDeadline < 0) {
    urgencyScore = 60 + Math.abs(daysUntilDeadline) * 2; // Overdue assignments get extra weight
  } else if (daysUntilDeadline < 1) {
    urgencyScore = 50;
  } else if (daysUntilDeadline <= 30) {
    urgencyScore = Math.round(50 - (daysUntilDeadline / 30) * 50);
  } else {
    urgencyScore = 0;
  }

  // Difficulty score
  const difficultyScore = { easy: 5, medium: 15, hard: 30 }[difficulty];

  // Estimated time score: more hours = slightly higher priority
  const timeScore = Math.min(estimatedHours, 10);

  return urgencyScore + difficultyScore + timeScore;
}

/**
 * Determine priority label from score.
 */
export function calcPriorityLabel(score: number): Priority {
  if (score >= 40) return "high";
  if (score >= 15) return "medium";
  return "low";
}

/**
 * Calculate days until deadline (negative = overdue).
 */
export function calcDaysUntilDeadline(deadline: Date): number {
  const now = new Date();
  const diffMs = deadline.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Determine if an assignment is overdue.
 */
export function isAssignmentOverdue(deadline: Date, completed: boolean): boolean {
  if (completed) return false;
  return deadline < new Date();
}

/**
 * Enrich a raw DB assignment row with all computed AI fields.
 */
export function enrichAssignment(raw: Assignment) {
  const suggestedStartDate = calcSuggestedStartDate(
    raw.deadline,
    raw.estimatedHours,
    raw.difficulty as Assignment["difficulty"]
  );
  const startDaysBeforeDeadline = calcStartDaysBeforeDeadline(
    raw.estimatedHours,
    raw.difficulty as Assignment["difficulty"]
  );
  const daysUntilDeadline = calcDaysUntilDeadline(raw.deadline);
  const isOverdue = isAssignmentOverdue(raw.deadline, raw.completed);
  const priorityScore = calcPriorityScore(
    raw.deadline,
    raw.estimatedHours,
    raw.difficulty as Assignment["difficulty"],
    raw.completed
  );
  const priority = calcPriorityLabel(priorityScore);

  return {
    ...raw,
    suggestedStartDate,
    startDaysBeforeDeadline,
    daysUntilDeadline,
    isOverdue,
    priorityScore,
    priority,
  };
}

/**
 * Generate daily study plan — select the top assignments to work on today.
 * Considers urgency, whether today is the suggested start date or past it,
 * and doesn't overwhelm with too many tasks.
 */
export function generateTodaysPlan(assignments: Assignment[]) {
  const now = new Date();
  const enriched = assignments
    .filter((a) => !a.completed)
    .map(enrichAssignment)
    .sort((a, b) => b.priorityScore - a.priorityScore);

  const recommendations = enriched.slice(0, 5).map((assignment) => {
    let reason: string;
    const daysLeft = assignment.daysUntilDeadline;

    if (assignment.isOverdue) {
      reason = `This assignment is overdue by ${Math.abs(daysLeft)} day${Math.abs(daysLeft) !== 1 ? "s" : ""}. Submit as soon as possible.`;
    } else if (daysLeft === 0) {
      reason = `Due today! Focus all available time on this assignment.`;
    } else if (daysLeft === 1) {
      reason = `Due tomorrow. Complete as much as possible today.`;
    } else if (assignment.suggestedStartDate <= now) {
      reason = `You should have started this already. Begin now to avoid last-minute stress.`;
    } else if (daysLeft <= 3) {
      reason = `Deadline is in ${daysLeft} days. High urgency — prioritize this today.`;
    } else if (assignment.difficulty === "hard") {
      reason = `This is a hard assignment. Starting early helps avoid overwhelm.`;
    } else {
      reason = `In your study plan to stay on track with upcoming deadlines.`;
    }

    // Suggest study time based on difficulty and urgency
    const suggestedHours = Math.min(
      assignment.estimatedHours,
      assignment.difficulty === "hard" ? 3 : 2
    );

    return {
      assignment,
      reason,
      suggestedHours,
    };
  });

  return recommendations;
}

/**
 * Rule-based chatbot — provides study advice based on the student's assignments.
 * Uses pattern matching and contextual awareness of their workload.
 */
export function generateChatResponse(
  message: string,
  assignments: Assignment[]
): { reply: string; suggestions: string[] } {
  const lower = message.toLowerCase();
  const enriched = assignments.filter((a) => !a.completed).map(enrichAssignment);
  const overdue = enriched.filter((a) => a.isOverdue);
  const dueToday = enriched.filter((a) => a.daysUntilDeadline === 0);
  const highPriority = enriched.filter((a) => a.priority === "high");

  // Pattern: asking about overdue or late work
  if (lower.includes("overdue") || lower.includes("late") || lower.includes("missed")) {
    if (overdue.length === 0) {
      return {
        reply: "Good news — you have no overdue assignments right now. Keep that streak going by working on your upcoming tasks before they slip.",
        suggestions: ["Show me what's due soon", "What should I work on today?", "Help me prioritize"],
      };
    }
    const titles = overdue.map((a) => a.title).join(", ");
    return {
      reply: `You have ${overdue.length} overdue assignment${overdue.length > 1 ? "s" : ""}: ${titles}. Submit them immediately — even incomplete work is better than nothing. Reach out to your instructor if you need an extension.`,
      suggestions: ["How do I catch up?", "What should I focus on first?", "Help me make a plan"],
    };
  }

  // Pattern: asking about today's tasks
  if (lower.includes("today") || lower.includes("right now") || lower.includes("start")) {
    if (enriched.length === 0) {
      return {
        reply: "You have no pending assignments. Enjoy the break — or use this time to get ahead on future coursework.",
        suggestions: ["Add a new assignment", "Tips for staying organized"],
      };
    }
    if (dueToday.length > 0) {
      const titles = dueToday.map((a) => a.title).join(", ");
      return {
        reply: `Focus on these assignments due today: ${titles}. Block out distractions, set a timer, and work in focused sessions of 25-45 minutes with short breaks.`,
        suggestions: ["How do I focus better?", "What's due this week?", "Pomodoro tips"],
      };
    }
    const top = enriched[0];
    return {
      reply: `Your highest priority today is "${top.title}" (${top.subject}) — due in ${top.daysUntilDeadline} days with ${top.difficulty} difficulty. I'd suggest spending ${top.estimatedHours > 2 ? "2-3 hours" : "1-2 hours"} on it today to make solid progress.`,
      suggestions: ["Show me all my assignments", "How do I avoid procrastinating?", "Study tips"],
    };
  }

  // Pattern: asking for a plan or schedule
  if (lower.includes("plan") || lower.includes("schedule") || lower.includes("organize") || lower.includes("priorit")) {
    if (enriched.length === 0) {
      return {
        reply: "You have no active assignments to plan around. Add your upcoming assignments and I can help you build a study schedule.",
        suggestions: ["Add a new assignment", "How does prioritization work?"],
      };
    }
    const topThree = enriched.slice(0, 3).map((a, i) => `${i + 1}. "${a.title}" — ${a.daysUntilDeadline <= 0 ? "OVERDUE" : `due in ${a.daysUntilDeadline} days`}, ${a.difficulty} difficulty`).join("\n");
    return {
      reply: `Here is your priority order based on urgency and difficulty:\n\n${topThree}\n\nFocus on items 1-2 today. Aim for at least one significant block of work per day to avoid piling everything up.`,
      suggestions: ["How long should I study each day?", "Tips for hard assignments", "What's due this week?"],
    };
  }

  // Pattern: asking about hard assignments or feeling overwhelmed
  if (lower.includes("hard") || lower.includes("difficult") || lower.includes("overwhelm") || lower.includes("stress")) {
    const hardOnes = enriched.filter((a) => a.difficulty === "hard");
    if (hardOnes.length > 0) {
      const names = hardOnes.map((a) => a.title).join(", ");
      return {
        reply: `Hard assignments like ${names} require more lead time. Break each one into smaller tasks — outline, research, draft, review. Work on them in shorter focused sessions rather than one long cramming session. Starting today, even for 30 minutes, makes a significant difference.`,
        suggestions: ["How do I break down big assignments?", "Study techniques for hard subjects", "Help me prioritize"],
      };
    }
    return {
      reply: "Feeling overwhelmed? Start with the single most urgent task and work for just 25 minutes. Often, the hardest part is beginning. Once you have momentum, continue. Break large assignments into smaller milestones so progress feels visible.",
      suggestions: ["What should I work on first?", "Pomodoro technique tips", "How to stay motivated"],
    };
  }

  // Pattern: procrastination advice
  if (lower.includes("procrastinat") || lower.includes("motivat") || lower.includes("focus") || lower.includes("distract")) {
    return {
      reply: "Procrastination is a habit you can break with structure. Try these: (1) Set a specific work time — treat it like a class. (2) Use the 2-minute rule: if you can start in 2 minutes, do it now. (3) Remove your phone from your workspace. (4) Commit to just 25 minutes — you can stop after if you want, but you usually won't.",
      suggestions: ["What should I work on today?", "Show my high priority tasks", "How do I set up a study routine?"],
    };
  }

  // Pattern: asking about a specific assignment
  if (highPriority.length > 0 && (lower.includes("assignment") || lower.includes("homework") || lower.includes("work"))) {
    const top = highPriority[0];
    return {
      reply: `Your most urgent assignment is "${top.title}" for ${top.subject}, due in ${top.daysUntilDeadline <= 0 ? "the past (overdue!)" : `${top.daysUntilDeadline} days`}. It's rated ${top.difficulty} difficulty with an estimated ${top.estimatedHours} hours. I suggest starting it ${top.isOverdue ? "immediately" : `no later than ${new Date(top.suggestedStartDate).toLocaleDateString()}`}.`,
      suggestions: ["Show all assignments", "Today's study plan", "How to tackle hard work"],
    };
  }

  // Default helpful response
  const pending = enriched.length;
  if (pending === 0) {
    return {
      reply: "You have no pending assignments at the moment. Great job staying on top of things! Feel free to ask me about study strategies, time management, or add new assignments to track.",
      suggestions: ["Study tips", "How does NEVERLATE.AI work?", "Time management advice"],
    };
  }

  return {
    reply: `You currently have ${pending} pending assignment${pending > 1 ? "s" : ""}. ${overdue.length > 0 ? `⚠ ${overdue.length} are overdue. ` : ""}${highPriority.length > 0 ? `${highPriority.length} are high priority. ` : ""}Ask me for a study plan, tips on specific subjects, or help prioritizing your workload.`,
    suggestions: ["Give me a study plan", "What should I do today?", "How do I stop procrastinating?"],
  };
}
