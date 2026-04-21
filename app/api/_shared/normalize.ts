import type {
  AdjustSuggestionResponse,
  TimelineResponse,
  TimelineTask,
  TimelineStep,
} from "@/lib/timeline";

function normalizeTask(task: unknown, index: number): TimelineTask {
  const taskRecord = typeof task === "object" && task ? task : {};
  const record = taskRecord as Record<string, unknown>;

  return {
    assignee:
      typeof record.assignee === "string" && record.assignee.trim()
        ? record.assignee.trim()
        : `Teammate ${index + 1}`,
    taskLabel:
      typeof record.taskLabel === "string" && record.taskLabel.trim()
        ? record.taskLabel.trim()
        : `Task ${index + 1}`,
  };
}

function normalizeStep(step: unknown, index: number): TimelineStep {
  const stepRecord = typeof step === "object" && step ? step : {};
  const record = stepRecord as Record<string, unknown>;
  const rawTasks = Array.isArray(record.tasks) ? record.tasks : [];

  return {
    title:
      typeof record.title === "string" && record.title.trim()
        ? record.title.trim()
        : `Step ${index + 1}`,
    description:
      typeof record.description === "string" && record.description.trim()
        ? record.description.trim()
        : "No description provided.",
    dueLabel:
      typeof record.dueLabel === "string" && record.dueLabel.trim()
        ? record.dueLabel.trim()
        : "Deadline: TBD",
    tasks:
      rawTasks.length > 0
        ? rawTasks.map(normalizeTask)
        : [normalizeTask({}, index)],
  };
}

export function normalizeTimelineResponse(value: unknown): TimelineResponse {
  const record =
    typeof value === "object" && value ? (value as Record<string, unknown>) : {};

  const rawSteps = Array.isArray(record.steps) ? record.steps : [];
  const steps = rawSteps.slice(0, 5).map(normalizeStep);

  return {
    title:
      typeof record.title === "string" && record.title.trim()
        ? record.title.trim()
        : "Generated Timeline",
    steps: steps.length > 0 ? steps : [normalizeStep({}, 0)],
  };
}

export function normalizeAdjustSuggestionResponse(
  value: unknown,
): AdjustSuggestionResponse {
  const record =
    typeof value === "object" && value ? (value as Record<string, unknown>) : {};
  const rawAffected = Array.isArray(record.affectedTeammates)
    ? record.affectedTeammates
    : [];
  const affectedTeammates = rawAffected
    .filter((name): name is string => typeof name === "string")
    .map((name) => name.trim())
    .filter(Boolean);
  const rawCoordinationNote =
    typeof record.coordinationNote === "string" ? record.coordinationNote : "";
  const rawAssigneeNote =
    typeof record.assigneeNote === "string" ? record.assigneeNote : "";
  const candidateNote = (rawCoordinationNote || rawAssigneeNote).trim();
  const isVagueCandidate =
    /another teammate|someone else|a teammate/i.test(candidateNote);
  const coordinationNote =
    candidateNote && !isVagueCandidate
      ? candidateNote
      : affectedTeammates.length > 0
        ? `Please coordinate with ${affectedTeammates.join(", ")} before reassigning this task.`
        : candidateNote || "No named teammate is currently assigned to this target task.";

  return {
    suggestionTitle:
      typeof record.suggestionTitle === "string" && record.suggestionTitle.trim()
        ? record.suggestionTitle.trim()
        : "AI Suggestion:",
    suggestionBody:
      typeof record.suggestionBody === "string" && record.suggestionBody.trim()
        ? record.suggestionBody.trim()
        : "You might consider adjusting this task allocation.",
    coordinationNote,
    affectedTeammates,
    assigneeNote: coordinationNote,
    adjustedTimeline: normalizeTimelineResponse(record.adjustedTimeline),
  };
}
