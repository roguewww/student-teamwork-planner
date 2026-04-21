import { NextResponse } from "next/server";
import { callAiJson } from "@/lib/ai-client";
import { buildAdjustSuggestionPrompt } from "@/lib/prompts";
import {
  type DatabaseUser,
  type DatabaseTask,
} from "@/lib/timeline";

type NegotiationType = "swap" | "share" | "reallocate" | "keep";

type AdjustNegotiationSuggestion = {
  type: NegotiationType;
  summary: string;
  reasoning: string;
  involvedPeople: string[];
  involvedTaskIds: number[];
  involvedTaskTitles: string[];
  suggestedTargetTaskId: number;
  suggestedTargetTaskTitle: string;
  suggestedTargetUser: string;
  message: string;
  confidence: number;
};

function normalizeTask(value: unknown): DatabaseTask | null {
  const record = typeof value === "object" && value ? (value as Record<string, unknown>) : null;
  if (!record) {
    return null;
  }

  const id = Number(record.id);
  const projectId = Number(record.project_id);
  const phaseId = Number(record.phase_id);

  if (!Number.isFinite(id) || !Number.isFinite(projectId) || !Number.isFinite(phaseId)) {
    return null;
  }

  const title = typeof record.title === "string" ? record.title.trim() : "";
  const assigneeName =
    typeof record.assignee_name === "string" ? record.assignee_name.trim() : "";

  if (!title || !assigneeName) {
    return null;
  }

  const assigneeId =
    record.assignee_id === null || record.assignee_id === undefined
      ? null
      : Number(record.assignee_id);

  return {
    id,
    project_id: projectId,
    phase_id: phaseId,
    assignee_id: Number.isFinite(assigneeId) ? assigneeId : null,
    assignee_name: assigneeName,
    title,
    due_date: typeof record.due_date === "string" ? record.due_date : null,
  };
}

function normalizeUser(value: unknown): DatabaseUser | null {
  const record = typeof value === "object" && value ? (value as Record<string, unknown>) : null;
  if (!record) {
    return null;
  }

  const id = Number(record.id);
  if (!Number.isFinite(id)) {
    return null;
  }

  const name = typeof record.name === "string" ? record.name.trim() : "";
  const email = typeof record.email === "string" ? record.email.trim() : "";

  return {
    id,
    name: name || email || `User #${id}`,
    email: email || null,
  };
}

function normalizeNegotiationType(value: unknown): NegotiationType {
  if (
    value === "swap" ||
    value === "share" ||
    value === "reallocate" ||
    value === "keep"
  ) {
    return value;
  }

  return "keep";
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeNumberArray(value: unknown): number[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => Number(item))
    .filter((item) => Number.isFinite(item));
}

function clampConfidence(value: unknown) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return 0.5;
  }

  return Math.max(0, Math.min(1, numeric));
}

function buildConversationalSuggestionMessage(input: {
  taskTitle: string;
  currentAssignee: string;
}) {
  return `You might consider switching to "${input.taskTitle}". ${input.currentAssignee} is currently assigned to this task—would you like to switch with ${input.currentAssignee}?`;
}

function hasRequiredMessageDetails(input: {
  message: string;
  taskTitle: string;
  currentAssignee: string;
}) {
  const normalizedMessage = input.message.toLowerCase();
  const mentionsYou = /\byou\b/.test(normalizedMessage);
  const hasQuestion = normalizedMessage.includes("?");
  const hasFirstPerson = /\b(i|we|our|us)\b/.test(normalizedMessage);
  const hasPronounReference = /\b(them|him|her)\b/.test(normalizedMessage);
  return (
    mentionsYou &&
    hasQuestion &&
    !hasFirstPerson &&
    !hasPronounReference &&
    normalizedMessage.includes(input.taskTitle.toLowerCase()) &&
    normalizedMessage.includes(input.currentAssignee.toLowerCase())
  );
}

function normalizeNegotiationSuggestion(
  raw: unknown,
  fallback: {
    selectedTask: DatabaseTask;
  },
): AdjustNegotiationSuggestion {
  const record =
    typeof raw === "object" && raw ? (raw as Record<string, unknown>) : {};
  const type = normalizeNegotiationType(record.type);
  const involvedPeople = normalizeStringArray(record.involvedPeople);
  const involvedTaskIds = normalizeNumberArray(record.involvedTaskIds);
  const involvedTaskTitles = normalizeStringArray(record.involvedTaskTitles);

  const suggestedTargetTaskId = Number(record.suggestedTargetTaskId);
  const hasTargetTaskId = Number.isFinite(suggestedTargetTaskId);
  const normalizedTargetTaskTitle =
    typeof record.suggestedTargetTaskTitle === "string" &&
    record.suggestedTargetTaskTitle.trim()
      ? record.suggestedTargetTaskTitle.trim()
      : fallback.selectedTask.title;
  const normalizedTargetUser =
    typeof record.suggestedTargetUser === "string" &&
    record.suggestedTargetUser.trim()
      ? record.suggestedTargetUser.trim()
      : fallback.selectedTask.assignee_name;
  const rawMessage =
    typeof record.message === "string" && record.message.trim()
      ? record.message.trim()
      : "";
  const normalizedMessage = hasRequiredMessageDetails({
    message: rawMessage,
    taskTitle: normalizedTargetTaskTitle,
    currentAssignee: normalizedTargetUser,
  })
    ? rawMessage
    : buildConversationalSuggestionMessage({
        taskTitle: normalizedTargetTaskTitle,
        currentAssignee: normalizedTargetUser,
      });

  return {
    type,
    summary:
      typeof record.summary === "string" && record.summary.trim()
        ? record.summary.trim()
        : `Keep ${fallback.selectedTask.title} as currently assigned.`,
    reasoning:
      typeof record.reasoning === "string" && record.reasoning.trim()
        ? record.reasoning.trim()
        : "The current assignment already fits the available project context.",
    involvedPeople:
      involvedPeople.length > 0
        ? involvedPeople
        : [fallback.selectedTask.assignee_name],
    involvedTaskIds:
      involvedTaskIds.length > 0
        ? involvedTaskIds
        : [fallback.selectedTask.id],
    involvedTaskTitles:
      involvedTaskTitles.length > 0
        ? involvedTaskTitles
        : [fallback.selectedTask.title],
    suggestedTargetTaskId: hasTargetTaskId
      ? suggestedTargetTaskId
      : fallback.selectedTask.id,
    suggestedTargetTaskTitle: normalizedTargetTaskTitle,
    suggestedTargetUser: normalizedTargetUser,
    message: normalizedMessage,
    confidence: clampConfidence(record.confidence),
  };
}

function buildMockNegotiationSuggestion(input: {
  selectedTask: DatabaseTask;
  allTasks: DatabaseTask[];
}): AdjustNegotiationSuggestion {
  const targetTask =
    input.allTasks.find((task) => task.id !== input.selectedTask.id) ??
    input.selectedTask;

  const isSameTask = targetTask.id === input.selectedTask.id;
  const strategy: NegotiationType = isSameTask ? "keep" : "swap";

  return {
    type: strategy,
    summary: isSameTask
      ? `Keep "${input.selectedTask.title}" as the current assignment.`
      : `Swap to "${targetTask.title}" for a better workload fit.`,
    reasoning: isSameTask
      ? "No clearly better alternative appears in the current task list."
      : "The target task appears to match the user's adjustment intent while preserving plan structure.",
    involvedPeople: [input.selectedTask.assignee_name],
    involvedTaskIds: isSameTask
      ? [input.selectedTask.id]
      : [input.selectedTask.id, targetTask.id],
    involvedTaskTitles: isSameTask
      ? [input.selectedTask.title]
      : [input.selectedTask.title, targetTask.title],
    suggestedTargetTaskId: targetTask.id,
    suggestedTargetTaskTitle: targetTask.title,
    suggestedTargetUser: targetTask.assignee_name,
    message: buildConversationalSuggestionMessage({
      taskTitle: targetTask.title,
      currentAssignee: targetTask.assignee_name,
    }),
    confidence: isSameTask ? 0.54 : 0.72,
  };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userIntent =
      typeof body.userIntent === "string" ? body.userIntent.trim() : "";
    const projectId =
      typeof body.projectId === "number"
        ? body.projectId
        : Number(body.projectId);
    const selectedTask = normalizeTask(body.selectedTask);
    const allTasks = Array.isArray(body.allTasks)
      ? body.allTasks
          .map(normalizeTask)
          .filter((task: DatabaseTask | null): task is DatabaseTask => task !== null)
      : [];
    const allUsers = Array.isArray(body.allUsers)
      ? body.allUsers
          .map(normalizeUser)
          .filter((user: DatabaseUser | null): user is DatabaseUser => user !== null)
      : [];

    if (!userIntent) {
      return NextResponse.json(
        { error: "Please describe what you want to change first." },
        { status: 400 },
      );
    }

    if (!Number.isFinite(projectId)) {
      return NextResponse.json(
        { error: "Missing or invalid projectId." },
        { status: 400 },
      );
    }

    if (
      !selectedTask ||
      !selectedTask.assignee_name ||
      !selectedTask.title
    ) {
      return NextResponse.json(
        { error: "Please choose one of your assigned tasks first." },
        { status: 400 },
      );
    }

    const payload = {
      projectId,
      userIntent,
      selectedTask,
      allTasks,
      allUsers,
    };

    console.log("[AI INPUT]", payload);

    const aiMode = process.env.AI_MODE || "mock";
    let result: unknown;

    const suggestion: AdjustNegotiationSuggestion =
      aiMode !== "mock"
        ? await (async () => {
            const prompt = buildAdjustSuggestionPrompt({
              projectId: payload.projectId,
              userIntent: payload.userIntent,
              selectedTask: payload.selectedTask,
              allTasks: payload.allTasks,
              allUsers: payload.allUsers,
            });

            result = await callAiJson<Record<string, unknown>>(prompt);
            console.log("[AI RAW OUTPUT]", result);

            return normalizeNegotiationSuggestion(result, {
              selectedTask: payload.selectedTask,
            });
          })()
        : (() => {
            const mockSuggestion = buildMockNegotiationSuggestion({
              selectedTask: payload.selectedTask,
              allTasks: payload.allTasks,
            });
            result = mockSuggestion;
            console.log("[AI RAW OUTPUT]", result);
            return mockSuggestion;
          })();

    return NextResponse.json(suggestion);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Something went wrong while adjusting the tasks.";

    console.error("\n[AI][adjust-tasks][error]", message);

    return NextResponse.json(
      { error: message },
      { status: 500 },
    );
  }
}
