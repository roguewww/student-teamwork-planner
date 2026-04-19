export const TEAM_MEMBERS = ["Alex", "Bob", "Alice"] as const;
export const CURRENT_USER = "Bob";

export type TimelineTask = {
  assignee: string;
  taskLabel: string;
};

export type TimelineStep = {
  title: string;
  description: string;
  dueLabel: string;
  tasks: TimelineTask[];
};

export type TimelineResponse = {
  title: string;
  steps: TimelineStep[];
};

export type AdjustSuggestionResponse = {
  suggestionTitle: string;
  suggestionBody: string;
  assigneeNote: string;
  adjustedTimeline: TimelineResponse;
};

function shortenText(value: string, maxLength: number) {
  return value.length > maxLength ? `${value.slice(0, maxLength - 3)}...` : value;
}

export function buildMockTimeline(assignment: string): TimelineResponse {
  const shortenedAssignment = shortenText(assignment, 80);

  return {
    title: "Generated Timeline",
    steps: [
      {
        title: "Research",
        description: `Review the assignment carefully and align on the scope: "${shortenedAssignment}"`,
        dueLabel: "Deadline: Apr/ 5, 2026",
        tasks: [
          { assignee: "Alex", taskLabel: "Review competitor positioning" },
          { assignee: "Bob", taskLabel: "Summarize student interview themes" },
          { assignee: "Alice", taskLabel: "Collect benchmark screenshots" },
        ],
      },
      {
        title: "Planning",
        description:
          "Turn the assignment into a few clear milestones the team can track together.",
        dueLabel: "Deadline: Apr/ 12, 2026",
        tasks: [
          { assignee: "Alex", taskLabel: "Draft project milestone outline" },
          { assignee: "Bob", taskLabel: "Define primary user persona" },
          { assignee: "Alice", taskLabel: "Prepare survey question shortlist" },
        ],
      },
      {
        title: "Delivery",
        description:
          "Build the first draft, collect feedback, and prepare the final presentation.",
        dueLabel: "Deadline: Apr/ 19, 2026",
        tasks: [
          { assignee: "Alex", taskLabel: "Organize final evidence folder" },
          { assignee: "Bob", taskLabel: "Finalize pitch deck narrative" },
          { assignee: "Alice", taskLabel: "Polish launch campaign mockups" },
        ],
      },
    ],
  };
}

export function buildAdjustedTimeline(
  timeline: TimelineResponse,
  feedback: string,
  selectedStepIndex: number,
  selectedAssignee: string,
  selectedTaskLabel: string,
): TimelineResponse {
  const shortenedFeedback = shortenText(feedback, 72);

  return {
    ...timeline,
    steps: timeline.steps.map((step, index) => {
      if (index !== selectedStepIndex) {
        return step;
      }

      return {
        ...step,
        title: `${step.title} (Adjusted)`,
        description: `AI updated "${selectedTaskLabel}" for ${selectedAssignee} based on the request: "${shortenedFeedback}"`,
        tasks: step.tasks.map((task) =>
          task.assignee === selectedAssignee &&
          task.taskLabel === selectedTaskLabel
            ? {
                ...task,
                taskLabel: `${selectedTaskLabel} (Adjusted)`,
              }
            : task,
        ),
      };
    }),
  };
}

export function buildAdjustSuggestion(
  timeline: TimelineResponse,
  feedback: string,
  selectedStepIndex: number,
  selectedAssignee: string,
  selectedTaskLabel: string,
): AdjustSuggestionResponse {
  const adjustedTimeline = buildAdjustedTimeline(
    timeline,
    feedback,
    selectedStepIndex,
    selectedAssignee,
    selectedTaskLabel,
  );

  return {
    suggestionTitle: "AI Suggestion:",
    suggestionBody: `You might consider switching from ${selectedTaskLabel} to a lighter follow-up task based on your request.`,
    assigneeNote: `${selectedAssignee} is currently assigned to this task.`,
    adjustedTimeline,
  };
}
