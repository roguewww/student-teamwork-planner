import type {
  AdjustSuggestionResponse,
  TimelineResponse,
} from "@/lib/timeline";

function formatSteps(timeline: TimelineResponse) {
  return timeline.steps.map((step, index) => ({
    index,
    title: step.title,
    dueLabel: step.dueLabel,
    description: step.description,
    tasks: step.tasks,
  }));
}

export function logGeneratedTimeline(payload: {
  mode: string;
  assignment: string;
  timeline: TimelineResponse;
}) {
  console.log("\n[AI][generate-timeline]");
  console.log("mode:", payload.mode);
  console.log("assignment:", payload.assignment);
  console.log("title:", payload.timeline.title);
  console.log("steps:", formatSteps(payload.timeline));
}

export function logAdjustSuggestion(payload: {
  mode: string;
  userIntent: string;
  selectedTaskLabel: string;
  suggestion: AdjustSuggestionResponse;
}) {
  console.log("\n[AI][adjust-tasks]");
  console.log("mode:", payload.mode);
  console.log("selectedTaskLabel:", payload.selectedTaskLabel);
  console.log("userIntent:", payload.userIntent);
  console.log("suggestionTitle:", payload.suggestion.suggestionTitle);
  console.log("suggestionBody:", payload.suggestion.suggestionBody);
  console.log("coordinationNote:", payload.suggestion.coordinationNote);
  console.log("affectedTeammates:", payload.suggestion.affectedTeammates);
  console.log("assigneeNote:", payload.suggestion.assigneeNote);
  console.log("adjustedTimelineTitle:", payload.suggestion.adjustedTimeline.title);
  console.log("adjustedSteps:", formatSteps(payload.suggestion.adjustedTimeline));
}
